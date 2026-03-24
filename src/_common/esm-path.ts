// helpers.ts
import { fileURLToPath } from 'url';
import { dirname } from 'path';

export function getDirname(metaUrl: string): string {
  return dirname(fileURLToPath(metaUrl));
}

export function getFilename(metaUrl: string): string {
  return fileURLToPath(metaUrl);
}
