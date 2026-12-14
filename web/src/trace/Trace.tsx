import { observePane } from '../components/observePane';
import { useProtectWork } from '../unloadGuard';
import { useEffect, useLayoutEffect, useRef, useState, useMemo, useImperativeHandle, type Ref } from 'react';
import { createPortal } from 'react-dom';
import { EXAMPLE, type TraceKind, type TraceProblem } from '../../../shared/trace';
import { compareExample, firstChange, type Recording as Film } from './compare';
import type { Files } from '../api';
import { Icon } from '../components/Icon';
import { askTutor } from '../components/tutorEvents';
import { CodeBlock } from '../components/CodeBlock';
import { boardCaption, boardTrack } from './board';
import { BoardWatch } from './BoardWatch';
import { Watch, short } from './Watch';
import { record, type Trial } from './record';
import { Examples } from './Examples';
import { failurePoint, lengthLimit } from './myExamples';
import { Plot, PlotContext } from './Plot';
import { Paint } from './PaintView';
import { callText } from './paint';
import { plotReading, type Channel } from './series';
import { recordedVisits, type TraceRequest } from './visits';
import { Visits } from './VisitBar';
import { CallTimeline } from './CallTimeline';

const event: Record<TraceKind, string> = {
  call: 'Function entered',
  each: 'Next item',
  test: 'Condition checked',
  step: 'Statement complete',
  set: 'Variable created',
  return: 'Function returned',
  throw: 'Error thrown',
  break: 'Leave this loop or case',
  continue: 'Skip to the next turn',
  wait: 'Waiting at await',
  resume: 'Resumed after await',
};
// Keep one recording per example, for the lifetime of this page. Back from a
// tutor question means the exact same values, even for a random example.
interface Bookmark {
  files?: Files;
  example: string;
  film: Film;
  index: number;
  speed: number;
}
function sameFiles(a?: Files, b?: Files) {
  return (
    a === b ||
    !!(
      a &&
      b &&
      Object.keys(a).length === Object.keys(b).length &&
      Object.keys(a).every((file) => a[file] === b[file])
    )
  );
}
type Props = {
  source: string;
  scope?: string;
  label?: string;
  onAsk?(): void;
  files?: Files;
  focus?: string[];
  proposal?: boolean;
  reference?: Files;
  jump?: (target: { file: string; line: number }) => void;
};
export interface TraceHandle {
  follow(request: TraceRequest): void;
}
export function Trace({
  source,
  scope,
  files,
  focus,
  jump,
  proposal,
  reference,
  label,
  onAsk,
  ref,
}: Props & { ref?: Ref<TraceHandle> }) {
  const bookmark = useRef<Bookmark | undefined>(undefined);
  const [pin, keep] = useState<Bookmark>();
  const [selection, select] = useState<Channel>();
  const [session, show] = useState<{
    host: HTMLElement;
    files?: Files;
    reference?: Files;
    destination?: TraceRequest;
  } | null>(null);
  useImperativeHandle(
    ref,
    () => ({
      follow(destination) {
        if (destination.locations.length) show({ host: document.body, files, reference, destination });
      },
    }),
    [files, reference],
  );
  const host = session?.host;
  useEffect(() => {
    const owner = host?.ownerDocument.defaultView;
    if (!owner) return;
    const close = () => show(null);
    owner.addEventListener('pagehide', close);
    return () => owner.removeEventListener('pagehide', close);
  }, [host]);
  const [example, set] = useState(source.trimEnd());
  useProtectWork(!!session || example !== source.trimEnd(), 'Open traces and temporary examples will close.');
  // A changed position brings a new input, but keeps any pinned run.
  useEffect(() => {
    set(source.trimEnd());
  }, [source]);
  return (
    <>
      <button
        type="button"
        className={label ? 'btn primary' : reference ? 'btn small' : files ? 'tab trace-tab' : 'trace-link'}
        title={
          reference
            ? 'Compare the output with your own code'
            : proposal
              ? 'Inspect and edit the example before running it in isolation'
              : files
                ? 'Watch your functions run with an editable input'
                : 'Edit this example and watch each line run'
        }
        aria-haspopup="dialog"
        onClick={(e) => show({ host: e.currentTarget.ownerDocument.body, files, reference })}
      >
        <Icon name="step" size={14} />{' '}
        {label ? label : reference ? 'Run both' : files ? 'Trace' : proposal ? 'Try example' : 'Step through'}
      </button>
      {host &&
        createPortal(
          <TracePlayer
            {...{
              source,
              scope,
              files: session.files,
              reference: session.reference,
              destination: session.destination,
              focus,
              jump,
              example,
              set,
              bookmark,
              pin,
              keep,
              selection,
              select,
              proposal,
              label,
              onAsk,
            }}
            close={() => show(null)}
          />,
          host,
        )}
    </>
  );
}

function TracePlayer({
  destination,
  source,
  scope,
  files,
  focus,
  jump,
  example,
  set,
  close,
  bookmark,
  pin,
  keep,
  selection,
  select,
  proposal,
  reference,
  label,
  onAsk,
}: Props & {
  destination?: TraceRequest;
  example: string;
  set: (s: string) => void;
  close: () => void;
  bookmark: { current: Bookmark | undefined };
  pin?: Bookmark;
  keep: (v: Bookmark | undefined) => void;
  selection?: Channel;
  select: (v?: Channel) => void;
}) {
  const [following, follow] = useState(destination);
  const [selected, choose] = useState(0);
  const [resume] = useState(() => {
    const saved = bookmark.current;
    return saved &&
      saved.example === example &&
      sameFiles(saved.files, files) &&
      (!reference || (pin?.example === example && sameFiles(pin.files, reference)))
      ? saved
      : undefined;
  });
  const [index, seek] = useState(() => {
    if (resume && destination)
      return recordedVisits(resume.film, destination.locations[0])[0] ?? resume.index;
    return resume?.index ?? 0;
  });
  const [playing, play] = useState(false);
  const [showCalls, toggleCalls] = useState(false);
  const [speed, rate] = useState(resume?.speed ?? 1);
  const [current, load] = useState<Film | undefined>(resume?.film);
  const [past, lookBack] = useState(false);
  const comparing = !!(pin && current && current !== pin.film);
  const lookingBack = past && comparing;
  const film = lookingBack ? pin!.film : current;
  const visits = useMemo(
    () => (current && following ? recordedVisits(current, following.locations[selected]) : []),
    [current, following, selected],
  );
  const byOutput = !!(label || reference);
  const board = useMemo(() => {
    if (!film || !(label || (scope && files?.['src/game.js']))) return;
    const track = boardTrack(film);
    return label || track.steps.some((step) => step?.piece) ? track : undefined;
  }, [label, film, scope, files]);
  const difference = useMemo(
    () => (!byOutput && pin && current && comparing ? firstChange(pin.film, current) : undefined),
    [pin, current, comparing, byOutput],
  );
  const outcome = useMemo(
    () => (byOutput && pin && current && comparing ? compareExample(pin.film, current) : undefined),
    [pin, current, comparing, byOutput],
  );
  const cursors = useRef({ mine: resume?.index ?? 0, theirs: outcome?.theirs ?? 0 });
  const displayed = lookingBack ? pin!.example : example;
  const viewFiles = lookingBack ? pin!.files : files;
  useLayoutEffect(() => {
    if (lookingBack && reference) return;
    const at = Math.max(0, Math.min(index, (current?.steps.length ?? 0) - 1));
    bookmark.current = current ? { example, files, film: current, index: at, speed } : undefined;
  }, [example, files, current, index, speed, bookmark, lookingBack, reference]);
  const [problem, note] = useState<TraceProblem>();
  const [editing, edit] = useState(!!proposal && !resume);
  const [shelf, openShelf] = useState(false);
  const cancelEdit = () => {
    if (shelf) {
      openShelf(false);
      return;
    }
    if (proposal && !current && !problem) close();
    else edit(false);
  };
  const [draft, update] = useState(example);
  const [beforeLoad, saveDraft] = useState<string>();
  const [run, repeat] = useState(0);
  const replay = useRef<{ number: number; trial: Trial } | undefined>(undefined);
  const dialog = useRef<HTMLDialogElement>(null);
  const viewer = useRef<HTMLDivElement>(null);
  const length = film?.steps.length ?? 0;
  const track =
    !!length && !!(film?.calls?.length || film?.steps.some((s) => film.points[s.point].kind === 'wait'));
  const calls = track && showCalls;
  const step = film?.steps[index];
  const point = step && film?.points[step.point];
  const lastPoint = film && film.near !== undefined ? film.points[film.near] : undefined;
  const file = point?.file ?? problem?.file ?? lastPoint?.file ?? EXAMPLE;
  const code = file === EXAMPLE ? displayed : (viewFiles?.[file] ?? '');
  const line = point?.line ?? problem?.line ?? lastPoint?.line;
  const busy = !film && !problem;
  const first = film?.checks?.first;
  const failure = first && film && index === failurePoint(film) ? first : undefined;
  const exactFailure = !!failure && failure.turn === step?.turn;
  const output = film?.output.slice(0, index === length - 1 ? undefined : step?.output);
  // The check is already visible at this step. Keep its console entry on later steps.
  const consoleLines =
    exactFailure && output?.at(-1) === ('Assertion failed ' + failure!.message).trimEnd()
      ? output.slice(0, -1)
      : output;
  const previous = useMemo(() => {
    if (film && point)
      for (let n = index - 1; n >= 0; n--) {
        const before = film.steps[n],
          p = film.points[before.point];
        if (p.file === point.file && p.scope === point.scope && before.call === step?.call)
          return { step: before, point: p };
      }
  }, [film, index, point]);
  const stops = useMemo(() => {
    const addresses = new Map<number, number[]>();
    film?.steps.forEach((step, i) => {
      const p = film.points[step.point];
      if (p.file !== file) return;
      if (!addresses.has(p.line)) addresses.set(p.line, []);
      addresses.get(p.line)!.push(i);
    });
    return addresses;
  }, [file, film]);
  const outside =
    film?.steps.findIndex((step, i) => i > index && film.points[step.point].file === EXAMPLE) ?? -1;
  const highlight = useMemo(() => new Set(line ? [line] : []), [line]);
  useLayoutEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    return () => modal.close();
  }, []);
  useEffect(() => {
    // A mentor can suggest a snippet. Only a deliberate Run starts it.
    if ((resume || proposal) && !run) return;
    const abort = new AbortController();
    async function start() {
      try {
        if (reference) keep(undefined);
        const saved = replay.current?.number === run ? replay.current.trial : undefined;
        const [next, other] = await Promise.all([
          saved ?? record(example, files, focus, abort.signal),
          reference ? record(example, reference, focus, abort.signal) : undefined,
        ]);
        if (abort.signal.aborted) return;
        if (!('steps' in next)) return note(next);
        if (other && !('steps' in other)) return note({ ...other, error: 'Reference · ' + other.error });
        load(next);
        if (other) {
          const match = compareExample(other, next);
          cursors.current = { mine: match.mine, theirs: match.theirs };
          keep({ example, files: reference, film: other, index: match.theirs, speed });
          seek(match.mine);
        } else if (saved) {
          seek(failurePoint(next));
        } else if (following) {
          seek(recordedVisits(next, following.locations[selected])[0] ?? 0);
        } else if (pin && byOutput) {
          const match = compareExample(pin.film, next);
          cursors.current = { mine: match.mine, theirs: match.theirs };
          seek(match.mine);
        } else if (pin) {
          const change = firstChange(pin.film, next);
          if (change) seek(Math.max(0, Math.min(change.index, next.steps.length - 1)));
        }
      } catch (e) {
        if (!abort.signal.aborted) note({ error: (e as Error).message });
      }
    }
    void start();
    return () => abort.abort();
  }, [example, run]);
  function move(n: number) {
    play(false);
    seek(Math.max(0, Math.min(n, length - 1)));
  }
  function toggle() {
    if (index >= length - 1) seek(0);
    play((p) => !p);
  }
  function selectVersion(old: boolean) {
    play(false);
    const source = old ? pin?.film : current;
    cursors.current[lookingBack ? 'theirs' : 'mine'] = index;
    const to = byOutput ? cursors.current[old ? 'theirs' : 'mine'] : index;
    seek(Math.max(0, Math.min(to, (source?.steps.length ?? 0) - 1)));
    lookBack(old);
  }
  function togglePin() {
    if (!current) return;
    selectVersion(false);
    keep(pin ? undefined : { files, film: current, example, index, speed });
  }
  function again(text: string, trial?: Trial) {
    // A saved case comes with a specific failure point to inspect.
    if (trial) follow(undefined);
    replay.current = trial ? { number: run + 1, trial } : undefined;
    openShelf(false);
    lookBack(false);
    edit(false);
    set(text);
    note(undefined);
    load(undefined);
    move(0);
    repeat((n) => n + 1);
  }
  useEffect(() => {
    if (!playing) return;
    if (index >= length - 1) {
      play(false);
      return;
    }
    const timer = setTimeout(() => seek(index + 1), 730 / speed);
    return () => clearTimeout(timer);
  }, [index, playing, length, speed]);
  useLayoutEffect(() => {
    if (editing) return;
    const el = viewer.current?.querySelector<HTMLElement>('.hl');
    if (!el) return;
    const page = el.closest('pre')!;
    function follow() {
      const { top, bottom } = el!.getBoundingClientRect();
      const view = page.getBoundingClientRect();
      if (top < view.top + 8 || bottom > view.bottom - 8)
        page.scrollTop += top - view.top - page.clientHeight * 0.38;
    }
    follow();
    return observePane(follow, page);
  }, [line, file, editing, lookingBack]);
  const pose = board?.steps[index];
  const boardInfo = pose ? boardCaption(pose) : '';
  const plotInfo =
    selection && current ? plotReading(selection, current, index, comparing ? pin?.film : undefined) : '';
  const changeAt =
    difference && (current?.steps[difference.index]?.turn ?? pin?.film.steps[difference.index]?.turn);
  const canvasReadout =
    step?.drawn && film?.paint
      ? 'Canvas call ' + step.drawn + ' · ' + callText(film.paint[step.drawn - 1])
      : '';
  function ask() {
    if (!step || !point || lookingBack) return;
    const vars = point.names.map((name, i) => name + ' = ' + short(step.values[i])).join(', ');
    const ctx = code
      .split('\n')
      .slice(Math.max(0, point.line - 4), point.line + 2)
      .join('\n');
    close();
    onAsk?.();
    askTutor(
      `I’m stepping through ${file} at line ${line} in ${point.scope}. ${event[point.kind]}.\n\n${ctx}${vars ? '\n\nValues now · ' + vars.slice(0, 420) : ''}${boardInfo ? '\n' + boardInfo : ''}${canvasReadout ? '\n' + canvasReadout : ''}${plotInfo ? '\n' + plotInfo : ''}\n\nCould you help me predict the next step before we run it?`,
    );
  }
  const problemText = problem?.error ?? film?.error;
  const near = problem ?? lastPoint;
  let message = point?.expression ?? (point ? event[point.kind] : '');
  if (step && point && point.kind === 'step' && previous) {
    const changes = point.names.flatMap((name, i) => {
      const old = previous.step.values[previous.point.names.indexOf(name)];
      const value = step.values[i];
      if (
        typeof old === 'object' &&
        old?.type === 'Array' &&
        typeof value === 'object' &&
        value?.type === 'Array' &&
        old.size !== value.size
      )
        return [name + '.length  ' + old.size + ' → ' + value.size];
      return JSON.stringify(value) !== JSON.stringify(old) ? [name] : [];
    });
    if (step.output > previous.step.output) message = 'Printed to the console';
    else if (changes.length === 1 && changes[0].includes('→')) message = changes[0];
    else if (changes.length) message = 'Changed ' + changes.join(', ');
  }
  if (exactFailure) message = 'Assertion failed';
  const caption = point ? 'Line ' + line + ' · ' + message : '';
  // Use the visible trace location and numeric readings, never string
  // contents, source or log lines. Asking explicitly makes a draft to review.
  const reading =
    point && step
      ? [
          (lookingBack ? (reference ? 'Reference · ' : 'Pinned run · ') : '') +
            'Step ' +
            step.turn +
            ' of ' +
            film!.count,
          'Line ' + line + ' · ' + (point.expression ? event[point.kind] : message),
          ...(boardInfo ? [boardInfo] : []),
          ...(plotInfo ? [plotInfo] : []),
          ...(film?.checks
            ? [film.checks.failed + ' of ' + film.checks.total + ' personal checks failed']
            : []),
          ...(canvasReadout ? [canvasReadout] : []),
          ...(calls
            ? [
                'Calls · ' +
                  point.scope +
                  (step.call !== undefined ? ' · entered on step ' + film?.calls?.[step.call]?.first : ''),
              ]
            : []),
          ...(changeAt ? ['First difference at step ' + changeAt] : []),
          ...point.names
            .flatMap((name, i) => {
              const sample = step.values[i];
              if (typeof sample === 'string' || sample === undefined) return [];
              if (
                sample &&
                typeof sample === 'object' &&
                !['Object', 'Array', 'Map', 'Set', 'Circular'].includes(sample.type)
              )
                return [];
              return [name + ' = ' + short(sample)];
            })
            .slice(0, 8),
        ].join(' · ')
      : '';
  function gutter(n: number) {
    const matches = stops.get(n);
    if (!matches) return;
    const to = matches.find((i) => i > index) ?? matches[0];
    return (
      <button
        type="button"
        className="trace-stop"
        tabIndex={-1}
        title={
          'Jump to line ' + n + ' · ' + matches.length + ' recorded step' + (matches.length === 1 ? '' : 's')
        }
        aria-label={'Jump to line ' + n}
        onClick={() => move(to)}
      >
        {n}
      </button>
    );
  }
  return (
    <dialog
      ref={dialog}
      className="trace-player"
      aria-label="JavaScript trace"
      data-trace={file}
      data-reading={reading}
      data-playing={playing}
      data-editing={editing}
      data-version={lookingBack ? 'pinned' : 'current'}
      onCancel={(e) => {
        e.preventDefault();
        if (editing) cancelEdit();
        else close();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') e.stopPropagation();
        if (
          editing ||
          e.ctrlKey ||
          e.metaKey ||
          e.altKey ||
          (e.target as HTMLElement).closest('input,textarea,select')
        )
          return;
        if (e.key === 'ArrowLeft') move(index - 1);
        else if (e.key === 'ArrowRight') move(index + 1);
        else if (e.key === 'Home') move(0);
        else if (e.key === 'End') move(length - 1);
        else return;
        e.preventDefault();
      }}
    >
      <div className="trace-box">
        <header role="presentation">
          <div className="trace-brand">
            <Icon name="step" size={18} />
            <strong>Trace</strong>
          </div>
          <span className="trace-context">
            {editing
              ? ''
              : calls
                ? 'Select a call or skip to its next statement.'
                : selection
                  ? 'Use the plot arrows to jump between changes.'
                  : film?.paint
                    ? 'Use the canvas arrows to jump between drawing calls.'
                    : 'Select a name with a graph icon to follow its value.'}
          </span>
          <div className="spacer" />
          {!editing && track && (
            <button
              type="button"
              className="btn small calls-toggle"
              aria-expanded={calls}
              title="See when each function ran and follow one call"
              onClick={() => {
                if (!calls) select();
                toggleCalls(!calls);
              }}
            >
              Calls
            </button>
          )}
          {!editing && !reference && (
            <button
              type="button"
              className="btn small trace-keep"
              aria-pressed={!!pin}
              title={
                pin ? 'Remove the saved run' : 'Keep this recording in this tab to compare your next run'
              }
              disabled={!pin && !current}
              onClick={() => {
                if (pin && !current) {
                  keep(undefined);
                  return;
                }
                togglePin();
              }}
            >
              <Icon name="bookmark" size={14} />
              {pin ? 'Unpin' : 'Pin run'}
            </button>
          )}
          {!editing && (
            <button
              type="button"
              className="btn small edit-example"
              disabled={busy || lookingBack}
              onClick={() => {
                play(false);
                update(example);
                saveDraft(undefined);
                edit(true);
              }}
            >
              Edit example
            </button>
          )}
          {editing && !shelf && files && scope && (
            <button type="button" className="btn small open-examples" onClick={() => openShelf(true)}>
              <Icon name="bookmark" size={14} /> My examples
            </button>
          )}
          <button className="icon-btn" type="button" aria-label="Close trace" onClick={close}>
            <Icon name="close" />
          </button>
        </header>
        {editing && shelf && files && scope ? (
          <Examples
            scope={scope}
            draft={draft}
            files={files}
            focus={focus}
            close={() => openShelf(false)}
            open={(text) => {
              if (text !== draft) saveDraft(draft);
              update(text);
              openShelf(false);
            }}
            watch={again}
          />
        ) : editing ? (
          <section className="trace-edit">
            <label htmlFor="trace-edit">
              example.js{' '}
              <span>
                {reference
                  ? 'Change the input for both runs. Your project files and grade stay as they are.'
                  : proposal
                    ? 'Review the mentor’s example before running it. It has no project files and won’t affect your grade.'
                    : scope
                      ? 'Try a different input. Use My examples to keep a copy, or Run to try it once.'
                      : 'Your edits last until you leave this page. They won’t affect your grade.'}
              </span>
            </label>
            <textarea
              id="trace-edit"
              spellCheck="false"
              autoFocus
              maxLength={lengthLimit}
              value={draft}
              autoCapitalize="off"
              onChange={(e) => update(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                  e.preventDefault();
                  again(draft);
                }
              }}
            />
            <div>
              {beforeLoad !== undefined ? (
                <button
                  className="btn small"
                  onClick={() => {
                    update(beforeLoad);
                    saveDraft(undefined);
                  }}
                >
                  Undo load
                </button>
              ) : (
                <button
                  className="btn small"
                  onClick={() => {
                    if (draft !== source.trimEnd()) saveDraft(draft);
                    update(source.trimEnd());
                  }}
                >
                  Restore original
                </button>
              )}
              <div className="spacer" />
              <button className="btn small" onClick={cancelEdit}>
                Cancel
              </button>
              <button
                className="btn primary small"
                title="Run the example · Ctrl + Enter"
                onClick={() => again(draft)}
              >
                <Icon name="play" size={15} /> Run
              </button>
            </div>
          </section>
        ) : (
          <>
            {pin && outcome ? (
              <div className={'trace-compare ' + (reference ? 'sample-outcome' : 'move-outcome')}>
                <div className="trace-switch" role="group" aria-label="Implementation">
                  <button type="button" aria-pressed={lookingBack} onClick={() => selectVersion(true)}>
                    {reference ? 'Reference' : 'Pinned'}
                  </button>
                  <button type="button" aria-pressed={!lookingBack} onClick={() => selectVersion(false)}>
                    {reference ? 'Yours' : 'Current'}
                  </button>
                </div>
                <button
                  className="compare-output"
                  type="button"
                  aria-label="Jump to the compared output"
                  onClick={() => {
                    cursors.current = { mine: outcome.mine, theirs: outcome.theirs };
                    move(lookingBack ? outcome.theirs : outcome.mine);
                  }}
                >
                  {outcome.field !== undefined ? (
                    <>
                      <strong>{outcome.field}</strong>
                      <code title={outcome.before}>{outcome.before}</code>
                      <Icon name="right" size={14} />
                      <code title={outcome.after}>{outcome.after}</code>
                    </>
                  ) : (
                    <>
                      <strong>{outcome.reported}</strong>
                      <span>
                        {pin.film.count} vs {current!.count} steps
                      </span>
                    </>
                  )}
                </button>
              </div>
            ) : (
              pin &&
              !reference && (
                <div className="trace-compare">
                  {comparing ? (
                    <>
                      <div className="trace-switch" role="group" aria-label="Recording">
                        <button type="button" aria-pressed={lookingBack} onClick={() => selectVersion(true)}>
                          Pinned
                        </button>
                        <button
                          type="button"
                          aria-pressed={!lookingBack}
                          onClick={() => selectVersion(false)}
                        >
                          Current
                        </button>
                      </div>
                      {difference ? (
                        <button
                          type="button"
                          className="trace-change"
                          onClick={() => move(difference.index)}
                          aria-label="Jump to first recorded difference"
                          title={
                            'First change in ' +
                            difference.field +
                            ' · ' +
                            difference.before +
                            ' → ' +
                            difference.after
                          }
                        >
                          <span>
                            First change ·{' '}
                            {current?.steps[difference.index]?.turn ??
                              pin.film.steps[difference.index]?.turn ??
                              'end'}
                          </span>
                          <code>{difference.field}</code>
                          <s>{difference.before}</s> <Icon name="right" size={13} />
                          <b>{difference.after}</b>
                        </button>
                      ) : (
                        <span>No differences in the recorded steps or output.</span>
                      )}
                    </>
                  ) : (
                    <span>
                      {busy
                        ? 'Comparing runs…'
                        : files
                          ? 'Pinned for this drill. Edit your code and reopen Trace, or change the example.'
                          : 'Pinned for this page. Edit the example to compare both runs.'}
                    </span>
                  )}
                </div>
              )
            )}
            {problemText && (
              <div className="trace-problem" role="alert">
                {near?.line ? 'Near ' + near.file + ' · line ' + near.line + ' · ' : ''}
                {problemText}
              </div>
            )}
            {following && current && !lookingBack && (
              <Visits
                request={following}
                selected={selected}
                stops={visits}
                index={index}
                truncated={current.count > length}
                go={move}
                close={() => follow(undefined)}
                choose={(slot) => {
                  choose(slot);
                  move(recordedVisits(current, following.locations[slot])[0] ?? 0);
                }}
              />
            )}
            <div className="trace-split">
              <section className="trace-source" ref={viewer}>
                <div className="trace-title">
                  <strong>{file}</strong>
                  {point && point.scope !== 'Example' && <span>{point.scope}</span>}
                  <div className="spacer" />
                  {!lookingBack && file !== EXAMPLE && jump && (
                    <button
                      className="icon-btn"
                      onClick={() => {
                        close();
                        jump({ file, line: line || 1 });
                      }}
                      aria-label="Open this line in the editor"
                      title="Open this line in the editor"
                    >
                      <Icon name="code" size={16} /> Editor
                    </button>
                  )}
                </div>
                <CodeBlock code={code} lang="js" highlight={highlight} showLang={false} gutter={gutter} />
                <div className="trace-tip">
                  <span>Click a line number to jump to its next visit.</span>
                  {file !== EXAMPLE && outside >= 0 && (
                    <button onClick={() => move(outside)}>
                      Back to example <Icon name="right" size={14} />
                    </button>
                  )}
                </div>
              </section>
              <section className="trace-readout">
                <div className="trace-title">
                  <strong>Values</strong>
                  {film?.checks &&
                    (film.checks.failed ? (
                      <button
                        type="button"
                        className="case-fail"
                        title={film.checks.first?.message}
                        aria-label="Go to first failed assertion"
                        onClick={() => move(failurePoint(film))}
                      >
                        {film.checks.failed} failed <Icon name="right" size={13} />
                      </button>
                    ) : (
                      <span className="case-ok">{film.checks.total} passed</span>
                    ))}
                  <div className="spacer" />
                  {point && !lookingBack && (
                    <button className="icon-btn" onClick={ask} aria-label="Ask mentor about this step">
                      <Icon name="chat" size={15} /> Ask mentor
                    </button>
                  )}
                </div>
                {point && step ? (
                  <div className="trace-watches">
                    <div className="trace-status" role="status">
                      {caption}
                    </div>
                    {failure &&
                      (exactFailure ? (
                        failure.message && <div className="case-label">{failure.message}</div>
                      ) : (
                        <div className="case-label">
                          Assertion outside the recorded steps{failure.message && ' · ' + failure.message}
                        </div>
                      ))}
                    {board && (
                      <BoardWatch
                        expanded={!!label}
                        track={board}
                        index={index}
                        turn={step.turn}
                        move={move}
                      />
                    )}
                    {film?.paint && <Paint film={film} index={index} move={move} />}
                    <PlotContext
                      value={{
                        selection,
                        select: (channel) => {
                          toggleCalls(false);
                          select(channel);
                        },
                      }}
                    >
                      <Watch compactGrid={!!pose && !!label} point={point} step={step} previous={previous} />
                    </PlotContext>
                    {film && film.count > length && (
                      <p className="trace-note">
                        This run took {film.count} steps. Showing the start
                        {film.steps.at(-1)!.turn > length ? ' and one later checkpoint' : ''}. Try a smaller
                        input to see every step.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="empty">
                    {busy
                      ? 'Running example…'
                      : problemText
                        ? 'Check the highlighted line and try again.'
                        : 'Try a statement such as const cells = [0, 1, 2].'}
                  </div>
                )}
                {!!consoleLines?.length && (
                  <section className="trace-log">
                    <strong>Console</strong>
                    <pre>{consoleLines.slice(-6).join('\n')}</pre>
                  </section>
                )}
              </section>
            </div>
            {calls && film && <CallTimeline film={film} index={index} move={move} />}
            {!calls && selection && current && (
              <Plot
                current={reference ? film! : current}
                pinned={comparing && !reference ? pin?.film : undefined}
                channel={selection}
                index={index}
                past={lookingBack && !reference}
                move={move}
                clear={() => select(undefined)}
              />
            )}
            <footer role="presentation">
              <button
                className="icon-btn"
                aria-label="Previous step"
                title="Previous step · Left"
                disabled={!index}
                onClick={() => move(index - 1)}
              >
                <Icon name="back" />
              </button>
              <button
                className="btn small primary"
                aria-label={playing ? 'Pause trace' : 'Play trace'}
                disabled={length < 2}
                onClick={toggle}
              >
                <Icon name={playing ? 'pause' : 'play'} />
              </button>
              <button
                className="icon-btn"
                aria-label="Next step"
                title="Next step · Right"
                disabled={index >= length - 1}
                onClick={() => move(index + 1)}
              >
                <Icon name="next" />
              </button>
              <input
                type="range"
                min={0}
                max={Math.max(0, length - 1)}
                value={index}
                aria-label="Trace position"
                aria-valuetext={step ? 'Step ' + step.turn + ' of ' + film!.count : undefined}
                disabled={length < 2}
                onChange={(e) => move(Number(e.target.value))}
              />
              <span>
                {step?.turn ?? 0} / {film?.count ?? 0}
              </span>
              <select aria-label="Trace speed" value={speed} onChange={(e) => rate(Number(e.target.value))}>
                {[0.5, 1, 2, 4, 8].map((n) => (
                  <option key={n} value={n}>
                    {n}×
                  </option>
                ))}
              </select>
              <button
                className="icon-btn"
                title="Run again"
                aria-label="Run example again"
                disabled={busy || lookingBack}
                onClick={() => again(example)}
              >
                <Icon name="refresh" size={16} />
              </button>
            </footer>
          </>
        )}
      </div>
    </dialog>
  );
}
