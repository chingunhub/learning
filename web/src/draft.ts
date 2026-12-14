import type { Files } from './api';
export interface SaveVersion {
  editor: string;
  revision: number;
}
export interface DraftState {
  files: Files;
  saved: boolean;
  error: string | null;
}
interface Options {
  initial: Files;
  readonly?: string[];
  save(files: Files, version: SaveVersion): Promise<unknown>;
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
  key: string;
  delay?: number;
}

/** Serial saves acknowledge a particular revision. The latest draft survives a failed request or reload. */
export function createDraft(options: Options) {
  const { storage, key } = options;
  const editor = crypto.randomUUID();
  let files = { ...options.initial };
  const editable = Object.keys(files).filter((path) => !options.readonly?.includes(path));
  const changed = new Map<string, number>();
  const retained = new Map<string, string>();
  const recovered = new Map<string, SaveVersion>();
  const fileKey = (path: string) => key + ':file:' + path;
  let revision = 0,
    acknowledged = 0;
  let error: string | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: Promise<void> | null = null;
  let disposed = false;
  const listeners = new Set<(state: DraftState) => void>();
  function retain(path: string) {
    const entry = JSON.stringify({ editor, revision, text: files[path] });
    try {
      storage?.setItem(fileKey(path), entry);
      retained.set(path, entry);
    } catch {
      /* Server saves still work if browser storage is full. */
    }
  }
  // Existing installations may have a single unsaved snapshot. Migrate only editable
  // differences. New per-file drafts let two tabs save different files independently.
  let legacy: Files = {};
  let legacyText: string | null = null;
  try {
    legacyText = storage?.getItem(key) ?? null;
    if (legacyText) legacy = JSON.parse(legacyText) ?? {};
  } catch {
    /* Ignore a malformed legacy draft. */
  }
  for (const path of editable) {
    let value = typeof legacy[path] === 'string' ? legacy[path] : undefined;
    try {
      const text = storage?.getItem(fileKey(path));
      if (text) {
        const cached = JSON.parse(text);
        if (typeof cached?.text === 'string') {
          value = cached.text;
          retained.set(path, text);
          if (
            typeof cached.editor === 'string' &&
            /^[A-Za-z0-9-]{1,80}$/.test(cached.editor) &&
            Number.isSafeInteger(cached.revision) &&
            cached.revision > 0
          )
            recovered.set(path, { editor: cached.editor, revision: cached.revision });
        }
      }
    } catch {
      /* Other files can still be recovered. */
    }
    if (value === undefined) continue;
    // A GET may reflect an in-memory edit whose disk write failed. Only a successful
    // save acknowledges a retained entry, even if the text already matches the server.
    if (value === files[path] && !retained.has(path)) continue;
    files[path] = value;
    changed.set(path, ++revision);
    if (!retained.has(path)) retain(path);
  }
  try {
    if (
      legacyText &&
      [...changed.keys()].every((path) => retained.has(path)) &&
      storage?.getItem(key) === legacyText
    )
      storage.removeItem(key);
  } catch {
    /* Keep the legacy draft for a later retry. */
  }
  const state = (): DraftState => ({
    files,
    saved: revision === acknowledged,
    error,
  });
  const notify = () => listeners.forEach((listener) => listener(state()));
  function batches() {
    const groups = new Map<string, { files: Files; version: SaveVersion }>();
    for (const path of changed.keys()) {
      const origin = recovered.get(path);
      if (origin && storage) {
        try {
          if (storage.getItem(fileKey(path)) !== retained.get(path)) continue;
        } catch {
          /* The original revision still orders retries on the server. */
        }
      }
      const version = origin ?? { editor, revision };
      const id = version.editor + ':' + version.revision;
      const batch = groups.get(id) ?? { files: {}, version };
      batch.files[path] = files[path];
      groups.set(id, batch);
    }
    return [...groups.values()];
  }
  const schedule = (delay = options.delay ?? 900) => {
    clearTimeout(timer);
    if (!disposed)
      timer = setTimeout(() => {
        void flush().catch(() => schedule(3000));
      }, delay);
  };
  async function flush(): Promise<void> {
    clearTimeout(timer);
    if (pending) {
      await pending;
      return flush();
    }
    if (acknowledged === revision) return;
    const saving = revision,
      snapshots = batches();
    pending = (async () => {
      await Promise.resolve(); // Also serialize a transport that throws synchronously.
      try {
        for (const snapshot of snapshots) await options.save(snapshot.files, snapshot.version);
        acknowledged = saving;
        error = null;
        for (const [path, lastEdit] of changed) {
          if (lastEdit > saving) continue;
          changed.delete(path);
          try {
            if (storage?.getItem(fileKey(path)) === retained.get(path)) storage?.removeItem(fileKey(path));
          } catch {
            /* harmless stale draft */
          }
          retained.delete(path);
          recovered.delete(path);
        }
      } catch (e) {
        error = 'Not saved: ' + (e as Error).message;
        throw e;
      } finally {
        pending = null;
        notify();
      }
    })();
    await pending;
    // Edits made during the request are a different revision, even before React renders again.
    if (acknowledged !== revision) return flush();
  }
  return {
    state,
    subscribe(listener: (state: DraftState) => void) {
      listeners.add(listener);
      listener(state());
      return () => {
        listeners.delete(listener);
      };
    },
    edit(next: Files) {
      const dirty = editable.filter((path) => typeof next[path] === 'string' && next[path] !== files[path]);
      if (!dirty.length) return;
      files = { ...files };
      revision++;
      error = null;
      for (const path of dirty) {
        files[path] = next[path];
        changed.set(path, revision);
        recovered.delete(path);
        retain(path);
      }
      notify();
      schedule();
    },
    flush,
    beacon(send: (files: Files, version: SaveVersion) => void) {
      if (acknowledged !== revision) {
        for (const batch of batches()) send(batch.files, batch.version);
      }
    },
    start() {
      if (acknowledged !== revision) schedule();
    },
    dispose() {
      disposed = true;
      clearTimeout(timer);
      listeners.clear();
    },
  };
}
