import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { maxLabels, versionTitle, type CodeVersion } from '../../../shared/versions';
import { api, type TaskData, type Files } from '../api';
import { Edits } from './Edits';
import { Icon } from './Icon';
import { FrameLab } from './FrameLab';
import { cleanTitle } from './Sidebar';

type CompareRun = { url: string; pin: Blob };
type Request = 'remove' | 'restore' | 'file';

function describe(at: string) {
  return new Date(at).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function Versions({
  task,
  active,
  files,
  close,
  restore,
}: {
  task: TaskData;
  active: string;
  files: Files;
  close: () => void;
  restore: (patch: Files) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [versions, show] = useState<CodeVersion[]>();
  const [id, pick] = useState('');
  const [file, select] = useState(active);
  const [name, change] = useState('');
  const [confirm, ask] = useState<Request>();
  const [error, note] = useState('');
  const [busy, wait] = useState(false);
  const [movie, watch] = useState<CompareRun>();
  const [attempt, retry] = useState(0);
  const choice = versions?.find((v) => v.id === id) ?? versions?.[0];
  const named = versions?.filter((v) => v.kind === 'named').length ?? 0;
  const changes = choice
    ? Object.keys(choice.files).filter(
        (f) => Object.hasOwn(files, f) && !task.readonly.includes(f) && files[f] !== choice.files[f],
      )
    : [];
  const path = changes.includes(file) ? file : changes[0];
  const canCompare = task.workspace === 'blockfall' && (task.step ?? -1) >= 2;
  useLayoutEffect(() => {
    const modal = ref.current!;
    modal.showModal();
    return () => modal.close();
  }, []);
  useEffect(() => {
    let here = true;
    api.versions(task.key).then(
      (v) => {
        if (here) show(v);
      },
      (e) => {
        if (here) note(e.message);
      },
    );
    return () => {
      here = false;
    };
  }, [task.key, attempt]);
  async function run(action: () => Promise<void>) {
    note('');
    wait(true);
    try {
      await action();
    } catch (err) {
      note((err as Error).message);
    } finally {
      wait(false);
      ask(undefined);
    }
  }
  function save() {
    if (!name.trim() || busy) return;
    void run(async () => {
      const all = await api.keep(task.key, files, 'named', name);
      show(all);
      change('');
      pick(all[0].id);
    });
  }
  function apply() {
    if (!choice || busy || !confirm) return;
    void run(async () => {
      if (confirm === 'remove') {
        show(await api.forget(task.key, choice.id));
        pick('');
      } else {
        // Capture the exact pre-restore sources first. Only the normal editor
        // save changes the work in progress. Grades and hints are untouched.
        const patches = Object.fromEntries(
          (confirm === 'file' ? [path] : changes).map((f) => [f, choice.files[f]]),
        );
        await api.keep(task.key, files, 'backup');
        restore(patches);
      }
    });
  }
  function compare() {
    if (!choice || busy || !canCompare) return;
    void run(async () => {
      async function build(data: Files, version: string) {
        const result = await api.preview(task.key, data);
        if (!result.ok || !result.url)
          throw Error(
            version + ' needs a fix before it can play. ' + (result.compileErrors?.[0]?.text ?? ''),
          );
        return result.url;
      }
      const saved = await build({ ...files, ...choice!.files }, 'This saved version');
      const response = await fetch(saved + '&rehearsal=1');
      if (!response.ok) throw Error('This preview expired. Try comparing again.');
      const pin = await response.blob();
      watch({ pin, url: await build(files, 'Current code') });
    });
  }
  return (
    <dialog
      ref={ref}
      aria-label="Code versions"
      className="code-versions"
      onCancel={(e) => {
        e.preventDefault();
        if (busy) return;
        if (movie) watch(undefined);
        else if (confirm) ask(undefined);
        else close();
      }}
    >
      <div className="versions-body">
        <header>
          {movie ? (
            <button className="btn small" onClick={() => watch(undefined)}>
              <Icon name="left" size={15} />
              Code
            </button>
          ) : (
            <h2>Versions</h2>
          )}
          <span>
            {movie && choice
              ? 'A · ' + versionTitle(choice) + '   /   B · Current code'
              : cleanTitle(task.title)}
          </span>
          <div className="spacer" />
          <button
            type="button"
            className="icon-btn"
            disabled={busy}
            aria-label="Close versions"
            onClick={close}
          >
            <Icon name="close" />
          </button>
        </header>
        {movie ? (
          <div className="version-film">
            <FrameLab archiveKey={task.key} url={movie.url} savedPin={movie.pin} visible detached={false} />
          </div>
        ) : (
          <>
            {error && (
              <div role="alert" className="version-error">
                {error}{' '}
                {!versions && (
                  <button
                    onClick={() => {
                      note('');
                      retry((n) => n + 1);
                    }}
                  >
                    Retry
                  </button>
                )}
              </div>
            )}
            {versions ? (
              <div className="version-content">
                <aside>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      save();
                    }}
                  >
                    <label htmlFor="version-name">
                      Save current code{' '}
                      <small>
                        {named}/{maxLabels}
                      </small>
                    </label>
                    <div>
                      <input
                        id="version-name"
                        placeholder="Name this version"
                        maxLength={52}
                        value={name}
                        disabled={busy || !!confirm}
                        autoComplete="off"
                        onChange={(e) => change(e.target.value)}
                      />
                      <button
                        type="submit"
                        className="btn primary small"
                        disabled={!name.trim() || !!confirm || busy || named >= maxLabels}
                      >
                        Save
                      </button>
                    </div>
                  </form>
                  {!!versions.length && (
                    <>
                      <div className="version-list" role="group" aria-label="Choose version">
                        {versions.map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            aria-pressed={choice?.id === v.id}
                            disabled={busy}
                            onClick={() => {
                              pick(v.id);
                              note('');
                              ask(undefined);
                              select(active);
                            }}
                          >
                            <Icon
                              name={
                                v.kind === 'passed' ? 'check' : v.kind === 'backup' ? 'refresh' : 'bookmark'
                              }
                              size={16}
                            />
                            <span>
                              <strong>{versionTitle(v)}</strong>
                              <small>{describe(v.at)}</small>
                            </span>
                          </button>
                        ))}
                      </div>
                      <select
                        aria-label="Saved version"
                        className="version-dropdown"
                        value={choice?.id}
                        disabled={busy}
                        onChange={(e) => {
                          pick(e.currentTarget.value);
                          note('');
                          ask(undefined);
                          select(active);
                        }}
                      >
                        {versions.map((v) => (
                          <option key={v.id} value={v.id}>
                            {versionTitle(v)} · {describe(v.at)}
                          </option>
                        ))}
                      </select>
                    </>
                  )}
                </aside>
                <div className="version-file">
                  {choice && path ? (
                    <>
                      <div className="diff-bar">
                        <select
                          aria-label="Changed files"
                          value={path}
                          onChange={(e) => {
                            select(e.target.value);
                            ask(undefined);
                          }}
                          disabled={busy || !!confirm}
                        >
                          {changes.map((f) => (
                            <option key={f}>{f}</option>
                          ))}
                        </select>
                        <small>
                          {changes.length} {changes.length === 1 ? 'file' : 'files'} changed
                        </small>
                        <div className="spacer" />
                        {canCompare && (
                          <button
                            type="button"
                            className="btn small"
                            disabled={!!confirm || busy}
                            onClick={compare}
                          >
                            <Icon name="film" size={16} />
                            Compare in motion
                          </button>
                        )}
                      </div>
                      <div className="diff-key">
                        <span>− Saved version</span>
                        <span>+ Current code</span>
                      </div>
                      <Edits key={choice.id + ':' + path} saved={choice.files[path]} now={files[path]} />
                    </>
                  ) : (
                    <div className="version-help">
                      <Icon name={choice ? 'check' : 'bookmark'} size={28} />
                      <h3>{choice ? 'No changes' : 'Keep a version before you experiment'}</h3>
                      <p>
                        {choice
                          ? 'The saved code matches your editor.'
                          : 'Name a copy now, or submit your drill. The latest code that passes all the checks is saved here automatically.'}
                      </p>
                      <p>
                        Versions belong to this drill in this learning run. Restoring code keeps your grades
                        and hints.
                      </p>
                    </div>
                  )}
                  {choice && (
                    <footer>
                      {confirm ? (
                        <>
                          <span>
                            {confirm === 'remove'
                              ? 'Remove “' + versionTitle(choice) + '” from your saved versions?'
                              : 'Restore ' +
                                (confirm === 'file' ? path : 'all ' + changes.length + ' changed files') +
                                '? Your current code will be saved as “Before last restore”.'}
                          </span>
                          <button
                            type="button"
                            className="btn small"
                            disabled={busy}
                            onClick={() => ask(undefined)}
                          >
                            Cancel
                          </button>
                          <button className="btn small primary" disabled={busy} type="button" onClick={apply}>
                            {confirm === 'remove' ? 'Remove version' : 'Apply restore'}
                          </button>
                        </>
                      ) : (
                        <>
                          {choice.kind === 'named' && (
                            <button
                              type="button"
                              className="version-delete"
                              disabled={busy}
                              onClick={() => ask('remove')}
                            >
                              Remove
                            </button>
                          )}
                          <div className="spacer" />
                          {changes.length > 1 && (
                            <button
                              className="btn small"
                              disabled={busy}
                              type="button"
                              onClick={() => ask('restore')}
                            >
                              Restore all
                            </button>
                          )}
                          {path && (
                            <button
                              className="btn small primary"
                              disabled={busy}
                              type="button"
                              onClick={() => ask('file')}
                            >
                              Restore file
                            </button>
                          )}
                        </>
                      )}
                    </footer>
                  )}
                </div>
              </div>
            ) : (
              !error && <div className="empty">Opening versions…</div>
            )}
          </>
        )}
      </div>
    </dialog>
  );
}
