import { File, FileMode, Paths, type FileHandle } from 'expo-file-system';

import { localVideo, videoFile } from './files';
import { makeBackup, parseImport } from './importExport';
import type { AppData } from './types';

// TC01 + uint32 (big-endian UTF-8 header length) + JSON header + video bytes in drill order.
const magic = [84, 67, 48, 49];
const maxHeader = 16 * 1024 * 1024;
const invalid = () => new Error('Backup incompleto o non valido.');

async function transfer(input: FileHandle, output: FileHandle, size: number) {
  while (size > 0) {
    const bytes = await input.readBytes(Math.min(size, 512 * 1024));
    if (!bytes.length) throw invalid();
    await output.writeBytes(bytes);
    size -= bytes.length;
  }
}

export async function exportFile(data: AppData) {
  const name = 'esercizi-tennis-' + Date.now();
  const videos: File[] = [];
  for (const { video } of data.drills) {
    if (video?.kind !== 'file') continue;
    const source = localVideo(video.uri);
    if (!source?.size) throw new Error('Video mancante. Ricollegalo oppure esporta solo i dati agli appunti.');
    videos.push(source);
  }
  const file = new File(Paths.cache, name + (videos.length ? '.tennis' : '.json'));
  const backup = makeBackup(data);
  parseImport(backup);
  const sizes = videos.map((v) => v.size);
  const header = new TextEncoder().encode(videos.length ? JSON.stringify({ ...JSON.parse(backup), sizes }) : backup);
  if (header.length > maxHeader) throw new Error('Archivio dati troppo grande.');
  file.create();
  try {
    const output = file.open(FileMode.WriteOnly);
    try {
      if (videos.length) {
        const prefix = new Uint8Array(8);
        prefix.set(magic);
        new DataView(prefix.buffer).setUint32(4, header.length);
        await output.writeBytes(prefix);
      }
      await output.writeBytes(header);
      for (const [i, video] of videos.entries()) {
        const input = video.open(FileMode.ReadOnly);
        try {
          await transfer(input, output, sizes[i]);
        } finally {
          input.close();
        }
      }
    } finally {
      output.close();
    }
    return { uri: file.uri, mimeType: videos.length ? 'application/octet-stream' : 'application/json' };
  } catch (error) {
    file.delete();
    throw error;
  }
}

export type ImportPlan = {
  data: AppData;
  missing: number;
  extract?: (created: File[]) => Promise<AppData>;
};

export function localPlan(data: AppData): ImportPlan {
  let missing = 0;
  const drills = data.drills.map((d) => {
    if (d.video?.kind !== 'file') return d;
    const video = localVideo(d.video.uri);
    if (!video) missing++;
    return { ...d, video: video ? { ...d.video, uri: video.uri } : null };
  });
  return { data: { ...data, drills }, missing };
}

/** Read only the manifest until the user confirms the replacement. */
export async function inspectFile(uri: string): Promise<ImportPlan> {
  const file = new File(uri);
  const input = file.open(FileMode.ReadOnly);
  try {
    const prefix = await input.readBytes(8);
    if (!magic.every((b, i) => prefix[i] === b)) {
      if (file.size > maxHeader) throw invalid();
      return localPlan(parseImport(await file.text()));
    }
    if (prefix.length !== 8) throw invalid();
    const length = new DataView(prefix.buffer, prefix.byteOffset).getUint32(4);
    if (!length || length > maxHeader || length + 8 > file.size) throw invalid();
    const header = await input.readBytes(length);
    if (header.length !== length) throw invalid();
    const text = new TextDecoder().decode(header);
    const data = parseImport(text);
    const sizes: number[] = JSON.parse(text).sizes;
    if (!Array.isArray(sizes) || sizes.length !== data.drills.filter((d) => d.video?.kind === 'file').length ||
        !sizes.every((n) => Number.isSafeInteger(n) && n > 0) ||
        sizes.reduce((n, size) => n + size, 8 + length) !== file.size) throw invalid();
    return {
      data,
      missing: 0,
      async extract(created) {
        const stream = file.open(FileMode.ReadOnly);
        const drills = [];
        try {
          stream.offset = 8 + length;
          let i = 0;
          for (const d of data.drills) {
            if (d.video?.kind !== 'file') {
              drills.push(d);
              continue;
            }
            const dest = videoFile(d.video.name);
            dest.create();
            created.push(dest);
            const output = dest.open(FileMode.WriteOnly);
            try {
              await transfer(stream, output, sizes[i]);
            } finally {
              output.close();
            }
            if (dest.size !== sizes[i++]) throw invalid();
            drills.push({ ...d, video: { ...d.video, uri: dest.uri } });
          }
          return { ...data, drills };
        } finally {
          stream.close();
        }
      },
    };
  } finally {
    input.close();
  }
}

export async function applyPlan(plan: ImportPlan, replace: (data: AppData) => Promise<void>) {
  const created: File[] = [];
  try {
    await replace(plan.extract ? await plan.extract(created) : plan.data);
  } catch (error) {
    for (const file of created) {
      try { file.delete(); } catch { /* best effort cleanup */ }
    }
    throw error;
  }
}
