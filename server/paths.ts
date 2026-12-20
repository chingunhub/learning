import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const CONTENT_DIR = join(ROOT, 'content');
/** Progress, logs and mentor threads. Git-ignored. */
export const DATA_DIR = process.env.BLOCKFALL_DATA ?? join(ROOT, 'data');
export const PORT = Number(process.env.BLOCKFALL_PORT ?? 21481);
