import { Directory, File, Paths } from 'expo-file-system';

/** Copies a video picked from the gallery into the app's folder, so it stays available. */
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
    // the file may already be gone: that is fine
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
