import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { maxLabels, type CodeVersion, type VersionKind } from '../shared/versions.js';
import type { Files } from './runner.js';

/** Keep these off the hot path for autosaves. A failed version write never
 * rewrites progress or empties a shelf that could still be recovered. */
export function versionShelf(dir: string, key: string) {
  if (!/^m\d\d\/[a-z0-9-]+$/.test(key)) throw Error('Unknown drill.');
  const folder = join(dir, 'versions');
  const path = join(folder, key.replace('/', '-') + '.json');
  function list(): CodeVersion[] {
    if (!existsSync(path)) return [];
    try {
      const values = JSON.parse(readFileSync(path, 'utf8'));
      if (
        Array.isArray(values) &&
        values.every(
          (v) =>
            v &&
            typeof v.name === 'string' &&
            ['passed', 'backup', 'named'].includes(v.kind) &&
            typeof v.id === 'string' &&
            typeof v.at === 'string' &&
            v.files &&
            typeof v.files === 'object' &&
            !Array.isArray(v.files) &&
            Object.values(v.files).every((value) => typeof value === 'string'),
        )
      )
        return values;
    } catch {
      /* Keep the original file intact. */
    }
    throw Error('Could not read versions for this drill. The saved copy has been left in place.');
  }
  function write(data: CodeVersion[]) {
    mkdirSync(folder, { recursive: true });
    const temp = path + '.' + randomUUID() + '.tmp';
    try {
      writeFileSync(temp, JSON.stringify(data), { flag: 'wx', mode: 0o600, flush: true });
      renameSync(temp, path);
    } catch {
      try {
        rmSync(temp, { force: true });
      } catch {
        /* Keep the previous shelf. */
      }
      throw Error('Could not save this version. Check free space and folder permissions.');
    }
    return data;
  }
  return {
    list,
    add(kind: VersionKind, files: Files, title = '') {
      const values = list();
      const name = kind === 'named' ? title.replace(/\s+/g, ' ').trim().slice(0, 52) : '';
      if (kind === 'named') {
        if (!name) throw Error('Name this version first.');
        const named = values.filter((v) => v.kind === 'named');
        if (named.some((v) => v.name.toLowerCase() === name.toLowerCase()))
          throw Error('That name is taken. Give this version another name.');
        if (named.length >= maxLabels)
          throw Error('This drill already has ' + maxLabels + ' named versions. Remove one to make room.');
      }
      if (!Object.keys(files).length) throw Error('There are no editable files to save.');
      const version = { kind, name, at: new Date().toISOString(), id: randomUUID(), files };
      return write([version, ...values.filter((v) => kind === 'named' || v.kind !== kind)]);
    },
    forget(id: string) {
      const values = list();
      if (!values.some((v) => v.kind === 'named' && v.id === id))
        throw Error('That named version is no longer available.');
      return write(values.filter((v) => v.id !== id));
    },
  };
}

/** A version can bring back earlier edits, never add or replace a provided file. */
export function versionFiles(source: Files, editable: Set<string>): Files {
  return Object.fromEntries(
    Object.entries(source).filter(([file, text]) => editable.has(file) && typeof text === 'string'),
  );
}
