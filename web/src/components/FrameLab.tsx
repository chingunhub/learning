import { useEffect, useMemo, useRef, useState } from 'react';
import { runId } from '../learningRun';
import { MoveLab, type MoveProject } from './MoveLab';
import { positionAt, experiments, type Position } from './moveCase';
import { FrameInspector } from './FrameInspector';
import { FrameReadings, observe } from './frameReadings';
import { Icon } from './Icon';
import { FrameTape, frameLimit, type Action, type FrameClock } from './frameTape';

type Reader = Window & { blockfallClock?: FrameClock };
type View = { frame: number; end: number; inputs: number; last: string; costs: string[] };
const stamp = (tick: number) => (tick / 60).toFixed(2) + 's';
const readView = (tape: FrameTape, costs: number[]): View => ({
  frame: tape.frame,
  end: tape.end,
  inputs: tape.count,
  last: tape.lastAction(),
  costs: costs.map((v) => (v < 0.005 ? '<0.01' : v.toFixed(2))),
});

type Control = {
  seek: (frame: number) => void;
  step: () => void;
  copy: () => Position | undefined;
  status: () => void;
  start: () => void;
  replay: () => void;
  reset: () => void;
  load: (source: string) => void;
};

/** A pin is a copy of the learner's compiled code. No reference solution enters either window. */
export function FrameLab({
  url,
  detached,
  visible,
  savedPin,
  archiveKey,
  project,
}: {
  project?: MoveProject;
  archiveKey?: string;
  url: string;
  detached: boolean;
  visible: boolean;
  savedPin?: Blob;
}) {
  const group = useRef<HTMLDivElement>(null);
  const [tape] = useState(() => new FrameTape());
  const loadedUrl = useRef('');
  const [live, setLive] = useState<Blob | null>(null);
  const [pin, setPin] = useState<Blob | null>(savedPin ?? null);
  const readings = useMemo(() => new FrameReadings(), [pin, live]);
  const [inspect, inspectFrame] = useState(false);
  const [scene, openScene] = useState<{ container: HTMLElement; original: Position; project: MoveProject }>();
  const [copyProblem, explain] = useState(false);
  function copy(container: HTMLElement) {
    playingNow(false);
    const original = controls.current?.copy();
    if (!project || !original || !experiments(project.files, original, project.focus).length) {
      explain(true);
      return;
    }
    explain(false);
    openScene({ container, original, project });
  }
  const [a, setA] = useState(false);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [failure, setFailure] = useState('');
  const [view, setView] = useState(() => readView(tape, []));
  const [speed, setSpeed] = useState(1);
  const [help, setHelp] = useState(false);
  const [target, setTarget] = useState<number | null>(null);
  const controls = useRef<Control | null>(null);
  const rate = useRef(1);
  const run = useRef(false);
  const to = useRef<number | null>(null);
  const destination = useRef(0);
  const [revision, rebuild] = useState(0);
  const playingNow = (start: boolean, until: number | null = null) => {
    run.current = start;
    to.current = until;
    setPlaying(start);
    if (start) controls.current?.start();
    else controls.current?.status();
  };
  const enabled = visible || detached;
  useEffect(() => {
    if (!enabled) playingNow(false);
  }, [enabled]);

  useEffect(() => {
    const stop = new AbortController();
    setFailure('');
    void (async () => {
      try {
        const response = await fetch(url + '&rehearsal=1', { signal: stop.signal });
        if (!response.ok) throw new Error('Preview expired. Build it again to record a run.');
        const blob = await response.blob();
        if (!stop.signal.aborted) {
          playingNow(false);
          destination.current = tape.frame;
          loadedUrl.current = url;
          setLive(blob);
        }
      } catch (e) {
        if (!stop.signal.aborted) setFailure((e as Error).message);
      }
    })();
    return () => stop.abort();
  }, [url, tape]);

  useEffect(() => {
    const container = group.current;
    if (!container || !live) return;
    let alive = true;
    const doc = container.ownerDocument;
    const host = doc.defaultView!;
    const urls = (pin ? [pin, live] : [live]).map((b) => URL.createObjectURL(b));
    const clocks: FrameClock[] = [];
    const costs = urls.map(() => 0);
    let raf = 0;
    let stampMs = 0;
    let elapsed = 0;
    let lastRead = 0;
    let samples = 0;
    setReady(false);
    setFailure('');
    controls.current = null;
    function update() {
      setView(readView(tape, costs));
    }
    function fail(error: unknown) {
      playingNow(false);
      setFailure(
        error instanceof Error || (error as Error)?.message
          ? (error as Error).message
          : 'The game stopped. Check the live preview for an error.',
      );
      setReady(false);
    }
    function draw(actions: Action[]) {
      for (let i = 0; i < clocks.length; i++) {
        const begin = performance.now();
        clocks[i].frame(tape.frame, actions);
        const cost = performance.now() - begin;
        costs[i] += (cost - costs[i]) / Math.min(60, samples + 1);
      }
      // Read after timing. Never charge the cost of the inspector to the learner.
      readings.put(
        tape.frame,
        clocks.map((clock) => {
          try {
            return observe(clock.read?.());
          } catch {
            return Object.create(null);
          }
        }),
      );
      samples++;
    }
    function step() {
      if (tape.frame === frameLimit) {
        playingNow(false);
        return;
      }
      try {
        draw(tape.advance());
        if (tape.frame >= (to.current ?? frameLimit)) playingNow(false);
      } catch (e) {
        fail(e);
      }
      destination.current = tape.frame;
    }
    function animate(ms: number) {
      if (!alive) return;
      if (run.current) {
        elapsed += Math.min(100, Math.max(0, ms - (stampMs || ms))) * rate.current;
        while (elapsed >= 1000 / 60 && run.current) {
          step();
          elapsed -= 1000 / 60;
        }
        if (ms - lastRead >= 60 || !run.current) {
          update();
          lastRead = ms;
        }
      }
      stampMs = ms;
      raf = run.current ? host.requestAnimationFrame(animate) : 0;
    }
    function input(action: Action) {
      if (!alive || !controls.current) return;
      if (tape.frame < tape.end) readings.truncate(tape.frame + 1);
      tape.record(action);
      to.current = null;
      if (!run.current) {
        step();
        update();
      }
    }
    function restart(at: number, until: number | null = null) {
      playingNow(false);
      destination.current = at;
      to.current = until;
      rebuild((n) => n + 1);
    }
    const loaded = urls.map(
      (src, i) =>
        new Promise<void>((resolve, reject) => {
          const wrapper = doc.createElement('div');
          wrapper.className = 'film-view';
          const iframe = doc.createElement('iframe');
          iframe.title = pin && i === 0 ? 'A · Pinned recording' : 'B · Current recording';
          if (pin) {
            const tag = doc.createElement('strong');
            tag.textContent = i === 0 ? 'A · Pinned' : 'B · Current';
            wrapper.append(tag);
          }
          iframe.onload = () => {
            if (!alive) return;
            const clock = (iframe.contentWindow as Reader | null)?.blockfallClock;
            if (!clock) {
              reject(new Error('This build has expired. Restart the live preview.'));
              return;
            }
            clocks[i] = clock;
            resolve();
          };
          iframe.src = src;
          wrapper.append(iframe);
          container.append(wrapper);
        }),
    );
    void Promise.all(loaded)
      .then(() => {
        if (!alive) return;
        const finishAt = destination.current;
        tape.rewind();
        draw([]);
        function restore() {
          if (!alive) return;
          const start = performance.now();
          try {
            while (tape.frame < finishAt && performance.now() - start < 13) draw(tape.advance());
            if (tape.frame < finishAt) {
              raf = host.requestAnimationFrame(restore);
              return;
            }
            raf = 0;
            for (const clock of clocks) clock.connect(input);
            controls.current = {
              status: update,
              copy: () => {
                try {
                  return positionAt(clocks.at(-1)?.read?.(), tape.frame);
                } catch {
                  return;
                }
              },
              start: () => {
                stampMs = elapsed = 0;
                if (!raf) raf = host.requestAnimationFrame(animate);
              },
              seek: (n) => restart(n),
              step: () => {
                playingNow(false);
                step();
                update();
              },
              replay: () => restart(0, tape.end),
              reset: () => {
                tape.reset();
                readings.truncate(0);
                restart(0);
              },
              load: (source) => {
                tape.load(source);
                readings.truncate(0);
                restart(tape.end);
              },
            };
            if (run.current) controls.current.start();
            else if (to.current) playingNow(true, to.current);
            setReady(true);
            setTarget(null);
            update();
          } catch (e) {
            fail(e);
          }
        }
        restore();
      })
      .catch((e) => {
        if (alive) fail(e);
      });
    return () => {
      alive = false;
      controls.current = null;
      host.cancelAnimationFrame(raf);
      container.replaceChildren();
      urls.forEach((src) => URL.revokeObjectURL(src));
    };
  }, [live, pin, revision, detached, tape, readings]);

  useEffect(() => {
    if (target === null || !ready) return;
    const timer = setTimeout(() => controls.current?.seek(target), 100);
    return () => clearTimeout(timer);
  }, [target, ready]);

  const done = view.frame >= frameLimit;
  return (
    <div className="frame-lab" data-live={playing}>
      <div className="transport">
        <button
          className="icon-btn"
          disabled={!ready}
          title={playing ? 'Pause' : done ? 'Replay from start' : 'Play'}
          aria-label={playing ? 'Pause run' : done ? 'Replay from start' : 'Play run'}
          onClick={() => (done ? controls.current?.replay() : playingNow(!playing))}
        >
          <Icon name={playing ? 'pause' : done ? 'refresh' : 'play'} size={15} />
        </button>
        <button
          className="icon-btn"
          disabled={!ready || done}
          title="Advance one 60 Hz frame"
          aria-label="Next frame"
          onClick={() => controls.current?.step()}
        >
          <Icon name="step" size={16} />
        </button>
        <select
          aria-label="Playback speed"
          value={speed}
          onChange={(e) => {
            rate.current = Number(e.target.value);
            setSpeed(rate.current);
          }}
        >
          {[0.1, 0.25, 0.5, 1, 2].map((v) => (
            <option value={v} key={v}>
              {v}×
            </option>
          ))}
        </select>
        {!savedPin && (
          <button
            className="tool-pin"
            disabled={!ready || !live}
            aria-pressed={!!pin}
            title={pin ? 'Release the pinned build' : 'Pin this build, then edit your code to compare'}
            onClick={() => {
              playingNow(false);
              setA(false);
              setPin(pin ? null : live);
            }}
          >
            {pin ? 'Unpin' : 'Pin A'}
          </button>
        )}
        <button
          className="icon-btn"
          aria-label="About frame lab"
          aria-expanded={help}
          onClick={() => setHelp(!help)}
        >
          ?
        </button>
      </div>
      {help && (
        <div className="film-help">
          <b>One seed, two versions</b>
          <p>
            Play up to 15 seconds at 60 Hz. Click in the game for keys. An input while paused advances one
            frame. Drag back and try a different move to replace the rest.
          </p>
          <p>
            {savedPin
              ? 'A is your saved version. B is the code in your editor.'
              : 'Pin A before editing. Expand to see both builds together.'}{' '}
            Both builds replay the same keys, cell clicks and preset buttons. Times measure JavaScript work
            per frame, excluding browser paint.
          </p>
          <p>
            Inspect a game field and follow the graph. Arrows jump between changes. The dotted lines mark
            inputs. First split shows when this field first differed. Earliest follows the first change across
            all watched fields.
          </p>
          <p>
            Inspect → Try a move copies the current board into an experiment. Paint a wall or move a piece
            there, then trace one call to your code. The original frame stays put.
          </p>
          <p>
            Sound is muted. Closing the lab discards the recording and any high scores.
            {archiveKey
              ? ' Use Inspect → Inputs to keep one recording per drill and run in this browser. Only the controls and their timing are saved.'
              : ''}
          </p>
          <button onClick={() => setHelp(false)}>Back to the game</button>
        </div>
      )}
      {pin && (
        <div className="film-switch">
          <button aria-pressed={a} onClick={() => setA(true)}>
            A · Pinned
          </button>
          <button aria-pressed={!a} onClick={() => setA(false)}>
            B · Current
          </button>
        </div>
      )}
      {failure && (
        <div className="film-error" role="alert">
          {failure}
        </div>
      )}
      {!ready && !failure && <span className="film-load">Restoring frame…</span>}
      <div
        ref={group}
        data-frame={ready ? view.frame : undefined}
        className={'film-views' + (pin ? ' pair' : '') + (a ? ' view-a' : ' view-b')}
      />
      <div className="film-footer">
        <div className="film-line">
          <button
            className="icon-btn"
            title="Replay inputs"
            aria-label="Replay inputs"
            disabled={!ready || !view.end}
            onClick={() => controls.current?.replay()}
          >
            <Icon name="refresh" size={15} />
          </button>
          <input
            aria-label="Seek to frame"
            min="0"
            max={Math.max(1, view.end)}
            type="range"
            disabled={!ready || !view.end}
            value={target ?? view.frame}
            onChange={(e) => {
              playingNow(false);
              setTarget(Number(e.target.value));
            }}
          />
          <output>{stamp(target ?? view.frame)}</output>
          <button
            disabled={!ready || !view.end}
            onClick={() => controls.current?.reset()}
            title="Clear the recording"
          >
            Reset
          </button>
        </div>
        <div className="film-stat">
          <span>
            Frame {target ?? view.frame} · {view.inputs} input{view.inputs === 1 ? '' : 's'} {view.last}
          </span>
          <span className="film-cost" title="Mean script time per frame">
            {view.costs.join(' / ')} ms
          </span>
          <button aria-expanded={inspect} onClick={() => inspectFrame(!inspect)}>
            Inspect
          </button>
        </div>
        {inspect && copyProblem && (
          <span role="alert" className="move-problem">
            Can’t copy this frame. Check the 20 independent grid rows and the piece fields, then try again.
          </span>
        )}
        {scene && (
          <MoveLab
            {...scene}
            pinned={!!pin}
            stale={scene.project.files !== project?.files}
            close={() => openScene(undefined)}
          />
        )}
        {inspect && (
          <FrameInspector
            copy={project && loadedUrl.current === url && target === null ? copy : undefined}
            data={readings}
            tape={tape}
            ready={ready}
            slot={archiveKey ? 'blockfall-tape:' + runId + ':' + archiveKey : undefined}
            seek={(n) => {
              setTarget(null);
              controls.current?.seek(n);
            }}
            load={(source) => {
              setTarget(null);
              controls.current?.load(source);
            }}
          />
        )}
      </div>
    </div>
  );
}
