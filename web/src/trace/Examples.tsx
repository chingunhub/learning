import { useLayoutEffect, useRef, useState } from 'react';
import type { Files } from '../api';
import { runId } from '../learningRun';
import { Icon } from '../components/Icon';
import { limit, readExamples, verdict, type SavedExample } from './myExamples';
import { record, type Trial } from './record';
import '../styles/examples.css';

interface Props {
  scope: string;
  draft: string;
  files: Files;
  focus?: string[];
  close: () => void;
  open: (text: string) => void;
  watch: (text: string, run: Trial) => void;
}

/** This shelf is local to one exercise in one run. Nothing from storage
 * runs on load. Each run gets its own worker and a fresh project copy. */
export function Examples({ scope, draft, files, focus, close, open, watch }: Props) {
  const key = 'blockfall:examples:' + runId + ':' + scope;
  const [list, show] = useState<SavedExample[]>([]);
  const [name, rename] = useState('');
  const [problem, note] = useState('');
  const [confirm, ask] = useState<{ id: string; kind: 'Remove' | 'Replace' }>();
  const [runs, report] = useState<Record<string, Trial>>({});
  const [running, active] = useState('');
  const controller = useRef<AbortController | null>(null);
  const preview =
    draft.split('\n').find((l) => l.includes('console.assert')) ?? draft.split('\n').find((l) => l.trim());
  const exact = list.find((s) => s.text === draft);
  const unique = !list.some((s) => s.name === name.trim());
  const canSave = !!draft.trim() && unique && !exact && list.length < limit;
  useLayoutEffect(() => {
    function read() {
      try {
        show(readExamples(localStorage.getItem(key)));
        note('');
      } catch {
        note('Could not load saved examples. Check browser storage.');
      }
    }
    read();
    const changed = (event: StorageEvent) => {
      if (event.key === key || event.key === null) {
        controller.current?.abort();
        active('');
        read();
        report({});
        ask(undefined);
      }
    };
    window.addEventListener('storage', changed);
    return () => {
      controller.current?.abort();
      window.removeEventListener('storage', changed);
    };
  }, [key]);
  function write(next: SavedExample[]) {
    try {
      if (JSON.stringify(readExamples(localStorage.getItem(key))) !== JSON.stringify(list)) {
        note('The list changed in another tab. Reopen My examples to see the new copy.');
        return;
      }
      localStorage.setItem(key, JSON.stringify(next));
      show(next);
      ask(undefined);
      note('');
      rename('');
    } catch {
      note('Could not save in this browser. Your draft is still in the editor.');
    }
  }
  function change(entry: SavedExample, action: 'Remove' | 'Replace') {
    if (action === 'Remove') write(list.filter((s) => s !== entry));
    else write(list.map((s) => (s === entry ? { ...s, id: crypto.randomUUID(), text: draft } : s)));
  }
  async function run() {
    const stop = new AbortController();
    controller.current = stop;
    ask(undefined);
    report({});
    for (const entry of list) {
      active(entry.id);
      const result = await record(entry.text, files, focus, stop.signal);
      if (stop.signal.aborted) return;
      report((prev) => ({ ...prev, [entry.id]: result }));
    }
    controller.current = null;
    active('');
  }
  const count = Object.keys(runs).length;
  return (
    <section className="example-shelf" aria-label="Saved examples">
      <header>
        <button className="icon-btn" aria-label="Back to example" onClick={close}>
          <Icon name="left" size={17} />
        </button>
        <h3>My examples</h3>
        <span className="spacer" />
        {running ? (
          <button
            className="btn small"
            onClick={() => {
              controller.current?.abort();
              active('');
            }}
          >
            Stop
          </button>
        ) : (
          <button className="btn primary small" disabled={!list.length} onClick={run}>
            <Icon name="play" size={14} /> Run all
          </button>
        )}
      </header>
      <div className="example-body">
        <p>
          Save a situation to try again after editing your project. Copies stay in this browser for this drill
          and learning run. They never affect your grade.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim() || running || !canSave) return;
            write([...list, { name: name.trim(), id: crypto.randomUUID(), text: draft }]);
          }}
        >
          <label htmlFor="example-name">Current example</label>
          <code>{preview?.trim() || 'Empty'}</code>
          {exact ? (
            <small>
              Already saved as <strong>{exact.name}</strong>
            </small>
          ) : list.length >= limit ? (
            <small>All {limit} slots are full. Replace one below or remove an older example.</small>
          ) : (
            <>
              <div>
                <input
                  type="text"
                  maxLength={48}
                  id="example-name"
                  aria-label="Example name"
                  autoComplete="off"
                  placeholder="Name this example"
                  value={name}
                  disabled={!!running}
                  onChange={(e) => rename(e.target.value)}
                />
                <button className="btn small" disabled={!name.trim() || !canSave || !!running}>
                  Save copy
                </button>
              </div>
              {!unique && <small>Choose a different name or replace the saved copy.</small>}
            </>
          )}
        </form>
        {problem && (
          <p role="alert" className="example-error">
            {problem}
          </p>
        )}
        <div className="example-divider">
          <strong>Saved here</strong>
          <span role="status">
            {running ? count + ' / ' + list.length + ' finished' : list.length + ' / ' + limit}
          </span>
        </div>
        <ul>
          {list.map((entry) => {
            const result = runs[entry.id];
            const status = result && verdict(result);
            const pending = confirm?.id === entry.id ? confirm : undefined;
            return (
              <li key={entry.id}>
                <div className="example-head">
                  <strong>{entry.name}</strong>
                  {status ? (
                    <b data-state={status.state}>{status.label}</b>
                  ) : running === entry.id ? (
                    <span>Running…</span>
                  ) : null}
                </div>
                {status?.detail ? (
                  <p data-state={status.state}>{status.detail}</p>
                ) : (
                  <code>
                    {entry.text.split('\n').find((l) => l.includes('console.assert')) ??
                      entry.text.split('\n')[0]}
                  </code>
                )}
                {pending ? (
                  <div className="example-actions">
                    <span>
                      {pending.kind === 'Replace'
                        ? 'Replace with the current example?'
                        : 'Remove this saved example?'}
                    </span>
                    <button type="button" className="btn small" onClick={() => ask(undefined)}>
                      Cancel
                    </button>
                    <button type="button" className="btn small" onClick={() => change(entry, pending.kind)}>
                      Yes, {pending.kind.toLowerCase()}
                    </button>
                  </div>
                ) : (
                  <div className="example-actions">
                    {result && (
                      <button
                        type="button"
                        className="btn small inspect-case"
                        onClick={() => watch(entry.text, result)}
                        disabled={!!running}
                      >
                        {status?.state === 'fail' ? 'Find failure' : 'See run'}
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn small"
                      onClick={() => open(entry.text)}
                      disabled={!!running}
                    >
                      Load
                    </button>
                    <span className="spacer" />
                    {!exact && draft.trim() && (
                      <button
                        type="button"
                        className="btn small"
                        disabled={!!running}
                        title="Replace with the current example"
                        onClick={() => ask({ kind: 'Replace', id: entry.id })}
                      >
                        Replace
                      </button>
                    )}
                    <button
                      type="button"
                      className="icon-btn"
                      disabled={!!running}
                      title="Remove saved example"
                      aria-label={'Remove ' + entry.name}
                      onClick={() => ask({ kind: 'Remove', id: entry.id })}
                    >
                      <Icon name="close" size={15} />
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <details open={!list.length}>
          <summary>How do I write a check?</summary>
          <p>
            Pick one thing that should be true. Say what went wrong in a short message. For a clock that
            should keep 35 ms after a slow frame, try this.
          </p>
          <pre>{"console.assert(game.dropTimer === 35,\n  'Lost the leftover time', game.dropTimer);"}</pre>
          <p>
            A false condition records a failure and the program continues. If no check runs, you’ll see “No
            checks”. Keep each example small enough to trace.
          </p>
        </details>
      </div>
    </section>
  );
}
