import { useEffect, useRef, useState } from 'react';
import { api, type LearningRun } from '../api';
import { flushEditors } from '../router';
import { interruptionWarning } from '../unloadGuard';
import { runId, switchRun } from '../learningRun';
import { Icon } from './Icon';
import { importPrevious } from '../previousBrowser';

export function LearningRuns({ dismiss }: { dismiss: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [runs, list] = useState<LearningRun[]>([]);
  const [error, note] = useState('');
  const [name, set] = useState('');
  const [pending, wait] = useState(false);
  const [imported, setImported] = useState<number | null>(null);
  async function recover() {
    if (pending) return;
    wait(true);
    note('');
    try {
      setImported(await importPrevious());
    } catch (err) {
      note((err as Error).message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    const host = dialog.current!;
    host.showModal();
    api.learningRuns().then(list, (e) => note(e.message));
    return () => host.close();
  }, []);
  async function enter(next?: LearningRun) {
    if (pending) return;
    const warning = interruptionWarning();
    if (warning && !confirm(warning + '\n\n' + (next ? 'Switch runs anyway?' : 'Start a fresh run anyway?')))
      return;
    wait(true);
    note('');
    try {
      await flushEditors();
      const saved = next ?? (await api.newRun(name));
      switchRun(saved.id);
    } catch (err) {
      note((err as Error).message);
      wait(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="run-title"
      className="run-picker"
      onClick={(e) => {
        if (!pending && e.target === dialog.current) dismiss();
      }}
      onCancel={(e) => {
        if (pending) e.preventDefault();
        else dismiss();
      }}
    >
      <div>
        <header>
          <h2 id="run-title">Learning runs</h2>
          <button
            type="button"
            className="icon-btn"
            disabled={pending}
            aria-label="Close learning runs"
            onClick={dismiss}
          >
            <Icon name="close" />
          </button>
        </header>
        <p>
          Start again with blank drills, a fresh review schedule and new mentor threads. Each run keeps its
          own code and progress on this computer. Your API keys and display preferences stay available.
        </p>
        <div className="saved-runs">
          {runs.map((run) => (
            <button
              key={run.id}
              disabled={pending || run.id === runId}
              aria-current={run.id === runId ? 'true' : undefined}
              onClick={() => void enter(run)}
            >
              <Icon name={run.id === runId ? 'check' : 'book'} />
              <strong>{run.name}</strong>
              {run.id === runId ? <small>Current</small> : <Icon name="next" size={15} />}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) void enter();
          }}
        >
          <label htmlFor="run-name">New run</label>
          <div>
            <input
              id="run-name"
              autoComplete="off"
              maxLength={42}
              placeholder="Name this run"
              value={name}
              onChange={(e) => set(e.currentTarget.value)}
            />
            <button className="btn primary" disabled={!name.trim() || pending} type="submit">
              Start fresh
            </button>
          </div>
        </form>
        {error && (
          <p className="run-error" role="alert">
            {error}
          </p>
        )}
        <small>Switching reloads this tab and closes any call or unsent chat draft.</small>
        {imported === null ? (
          <button type="button" className="import-previous" disabled={pending} onClick={() => void recover()}>
            Import bookmarks and recordings from the old address
          </button>
        ) : (
          <small role="status">{imported ? 'Imported ' + imported + ' saved entries. Reload to see them.' : 'No missing entries in this browser.'}</small>
        )}
      </div>
    </dialog>
  );
}
