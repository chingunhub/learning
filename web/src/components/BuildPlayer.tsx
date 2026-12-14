import { CourseLink } from './CourseLink';
import { useEffect, useRef, useState } from 'react';
import type { Playable, ProjectPart } from '../../../shared/builds';
import { api, type ItemSummary } from '../api';
import { runUrl } from '../learningRun';
import { useProtectWork } from '../unloadGuard';
import { CourseIcon } from '../art/CourseArt';
import { cleanTitle } from './Sidebar';
import { Icon } from './Icon';

interface PartProps {
  parts: ProjectPart[];
  apply: (folders: string[]) => void;
  cancel: () => void;
}

/** Choosing a source only changes the next performance and ZIP. */
function Sources({ parts, apply, cancel }: PartProps) {
  const host = useRef<HTMLDialogElement>(null);
  const initial = parts.filter((p) => p.personal).map((p) => p.folder);
  const [draft, select] = useState(initial);
  const changed = parts.some((part) => draft.includes(part.folder) !== part.personal);
  const available = parts.filter((p) => p.passed === p.total);
  const all = available.length > 0 && draft.length === available.length;
  useEffect(() => {
    const dialog = host.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={host}
      className="source-chooser"
      aria-label="Earlier projects"
      onCancel={(e) => {
        e.preventDefault();
        e.stopPropagation();
        cancel();
      }}
    >
      <div className="source-title">
        <h2>Earlier projects</h2>
        <button className="icon-btn" aria-label="Close sources" onClick={cancel}>
          <Icon name="close" />
        </button>
      </div>
      <p>
        This game imports files from other courses. Use your finished projects here and in the download. Your
        graded drills keep their original libraries.
      </p>
      <div className="source-list">
        {parts.map((part) => {
          const own = draft.includes(part.folder);
          const ready = part.passed === part.total;
          return (
            <div key={part.folder} className={'source-row' + (own ? ' personal' : '')}>
              <CourseIcon number={part.course} />
              <div>
                <strong>{part.name}</strong>
                <details>
                  <summary>
                    {part.folder}/ · {part.imported.length} {part.imported.length === 1 ? 'file' : 'files'}
                  </summary>
                  <div>
                    {part.imported.map((f) => (
                      <code key={f}>{f.slice(part.folder.length + 1)}</code>
                    ))}
                  </div>
                </details>
              </div>
              {ready ? (
                <label>
                  <input
                    type="checkbox"
                    aria-label={'Use my code from ' + part.name}
                    checked={own}
                    onChange={() =>
                      select(own ? draft.filter((f) => f !== part.folder) : [...draft, part.folder])
                    }
                  />{' '}
                  My code
                </label>
              ) : (
                <span className="source-locked">
                  <Icon name="lock" size={13} />
                  {part.passed}/{part.total} drills
                </span>
              )}
            </div>
          );
        })}
      </div>
      <div className="source-actions">
        {available.length > 0 ? (
          <button className="btn small" onClick={() => select(all ? [] : available.map((p) => p.folder))}>
            {all ? 'Use supplied code' : 'Use all mine'}
          </button>
        ) : (
          <small>Finish a course above to use your version.</small>
        )}
        <div className="spacer" />
        {changed ? (
          <button
            className="btn small primary"
            onClick={() => apply(parts.filter((p) => draft.includes(p.folder)).map((p) => p.folder))}
          >
            Rebuild &amp; play
          </button>
        ) : (
          <button className="btn small primary" onClick={cancel}>
            Back to game
          </button>
        )}
      </div>
    </dialog>
  );
}

/** Revisit any earned version with the learner's current, saved edits. */
export function BuildPlayer({ builds, close }: { builds: ItemSummary[]; close: () => void }) {
  const [chosen, set] = useState(builds.at(-1)!.key);
  const [version, restart] = useState(0);
  const [use, choose] = useState<string[]>([]);
  const [sources, show] = useState(false);
  const [game, display] = useState<Playable>();
  useProtectWork(!!game, 'The current game will end.');
  const host = useRef<HTMLDialogElement>(null);
  const [error, note] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const dialog = host.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  useEffect(() => {
    let current = true;
    display(undefined);
    note('');
    api.build(chosen, use).then(
      (result) => {
        if (current) display(result);
      },
      (e) => {
        if (current) note(e.message);
      },
    );
    return () => {
      current = false;
    };
  }, [chosen, use, version]);
  async function save() {
    setBusy(true);
    note('');
    try {
      const path = '/api/builds/' + chosen + '?download=1&use=' + encodeURIComponent(use.join(','));
      const res = await fetch(runUrl(path));
      if (!res.ok)
        throw new Error(
          res.status === 422 ? await res.text() : 'Could not package this drill. Try opening the editor.',
        );
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement('a');
      a.href = url;
      a.download = 'blockfall-' + chosen.replace('/', '-') + '.zip';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (e) {
      note((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog className="build-player" ref={host} aria-label="My builds" onCancel={close}>
      <header>
        <strong>My builds</strong>
        <select
          aria-label="Choose a passed drill"
          value={chosen}
          disabled={busy}
          onChange={(e) => {
            choose([]);
            set(e.currentTarget.value);
          }}
        >
          {builds.map((b) => (
            <option value={b.key} key={b.key}>
              {b.step != null ? b.step + 1 + ' · ' : ''}
              {cleanTitle(b.title)}
            </option>
          ))}
        </select>
        <div className="spacer" />
        {!!game?.parts.length && (
          <button
            className="btn small source-toggle"
            onClick={() => show(true)}
            disabled={busy}
            aria-haspopup="dialog"
          >
            <Icon name="folder" size={16} /> Sources{use.length > 0 ? ' · ' + use.length : ''}
          </button>
        )}
        <button
          className="icon-btn"
          disabled={busy}
          aria-label="Restart this build"
          onClick={() => restart((n) => n + 1)}
        >
          <Icon name="refresh" />
        </button>
        <button className="icon-btn" aria-label="Close player" onClick={close}>
          <Icon name="close" />
        </button>
      </header>
      {game ? (
        <iframe title="Saved game" src={game.url} key={game.url} onLoad={(e) => e.currentTarget.focus()} />
      ) : (
        <div className="demo-wait">
          {error ? (
            <div className="build-issue" role="alert">
              <p>{error}</p>
              {!!use.length && (
                <button className="btn small" onClick={() => choose([])}>
                  Use supplied libraries
                </button>
              )}
            </div>
          ) : (
            'Building your game…'
          )}
        </div>
      )}
      <footer>
        <span>
          {use.length
            ? use.length === 1
              ? 'Using one earlier project of yours.'
              : 'Using ' + use.length + ' earlier projects of yours.'
            : 'Uses your latest saved code for this drill.'}
        </span>
        <CourseLink className="btn small" href={'/learn/' + chosen}>
          <Icon name="code" size={15} /> Open drill
        </CourseLink>
        <button
          className="btn small primary"
          onClick={() => void save()}
          disabled={busy || !game}
          title="Save a ZIP with your code and the playable game"
        >
          {busy ? 'Packing…' : 'Download project'}
        </button>
      </footer>
      {game && error && (
        <p className="run-error" role="alert">
          {error}
        </p>
      )}
      {sources && game && (
        <Sources
          parts={game.parts}
          apply={(folders) => {
            show(false);
            choose(folders);
          }}
          cancel={() => show(false)}
        />
      )}
    </dialog>
  );
}
