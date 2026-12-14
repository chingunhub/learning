import type { Files } from './runner.js';

/** Recovered edits can arrive from another tab on behalf of their original editor. */
export function createSaveOrder() {
  const editors = new Map<string, Map<string, number>>();
  return (key: string, files: Files, value: unknown, save: (accepted: Files) => void) => {
    if (value === undefined) {
      save(files);
      return;
    } // Older clients and local tools remain compatible.
    const v = value as { editor?: unknown; revision?: unknown };
    if (
      !v ||
      typeof v.editor !== 'string' ||
      !/^[A-Za-z0-9-]{1,80}$/.test(v.editor) ||
      !Number.isSafeInteger(v.revision) ||
      Number(v.revision) < 1
    )
      throw new Error('Invalid save revision');
    const id = key + ':' + v.editor;
    const revisions = editors.get(id) ?? new Map<string, number>();
    const revision = Number(v.revision);
    const accepted = Object.fromEntries(
      Object.entries(files).filter(([path]) => (revisions.get(path) ?? 0) < revision),
    );
    if (!Object.keys(accepted).length) return;
    save(accepted);
    for (const path of Object.keys(accepted)) revisions.set(path, revision);
    editors.delete(id);
    editors.set(id, revisions);
    if (editors.size > 1000) editors.delete(editors.keys().next().value!);
  };
}
