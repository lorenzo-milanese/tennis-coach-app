import { Directory, File, Paths } from 'expo-file-system';

/** Copia un video scelto dalla galleria nella cartella dell'app, così resta disponibile. */
export async function keepVideo(uri: string, name: string): Promise<string> {
  const dir = new Directory(Paths.document, 'video');
  if (!dir.exists) dir.create({ intermediates: true });
  const safe = name.replace(/[^\w.-]+/g, '_') || 'video.mp4';
  const dest = new File(dir, `${Date.now()}-${safe}`);
  await new File(uri).copy(dest);
  return dest.uri;
}

export function removeFile(uri: string) {
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    // il file può non esistere più: va bene così
  }
}

export async function writeTemp(name: string, text: string): Promise<string> {
  const f = new File(Paths.cache, name);
  if (f.exists) f.delete();
  f.create();
  await f.write(text);
  return f.uri;
}

export function readText(uri: string): Promise<string> {
  return new File(uri).text();
}
