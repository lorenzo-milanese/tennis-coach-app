import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { newId } from './constants';

export function videoFile(name: string) {
  const dir = new Directory(Paths.document, 'video');
  if (!dir.exists) dir.create({ intermediates: true });
  const safe = name.replace(/[^\w.-]+/g, '_') || 'video.mp4';
  return new File(dir, newId('clip-') + '-' + safe);
}

/** Resolve only the app's own video files, also after a container path change. */
export function localVideo(uri: string) {
  if (Platform.OS === 'web') return null;
  const name = uri.match(/\/video\/([\w.-]+)$/)?.[1];
  if (!name || name === '.' || name === '..') return null;
  const file = new File(Paths.document, 'video', name);
  return file.exists ? file : null;
}

export async function keepVideo(uri: string, name: string): Promise<string> {
  const dest = videoFile(name);
  await new File(uri).copy(dest);
  return dest.uri;
}
