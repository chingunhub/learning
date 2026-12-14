import { CourseLink } from './CourseLink';
import { useEffect, useRef, useState } from 'react';
import { useCurriculum } from '../App';
import { CourseIcon } from '../art/CourseArt';
import { onLinkClick } from '../router';
import { Icon } from './Icon';
import { stageProgress } from './moduleProgress';
import type { Stage } from '../../../shared/stages';

type Id = Stage['number'];
type Stop = { short: string; from: Id[]; why: string; first: string; bring: string };
const stops: Record<Id, Stop> = {
  1: {
    short: 'Blockfall',
    from: [],
    why: 'Start here if you want to understand every move on the board.',
    first: 'Draw a square, keep twenty rows separate and pay for each drop with elapsed time.',
    bring: 'The game starts with an empty grid. The engine you finish here can power six more courses.',
  },
  2: {
    short: 'CPU opponent',
    from: [1],
    why: 'Find out how a computer can choose a move without trying every possible future.',
    first: 'Measure a bumpy stack, compare moves and search for a path under a ledge.',
    bring:
      'The supplied engine handles the pieces and the rules. You write the move finder and play it over twelve turns.',
  },
  3: {
    short: 'Replay lab',
    from: [2],
    why: 'Take over a recording before a missed spin. Share the setup and race your fastest finish.',
    first: 'Keep the quiet frames between commands. Then rewind, edit a key and find the first difference.',
    bring:
      'The game supplies its rules and the CPU supplies movement. Multiplayer reuses your comparison code for both seats.',
  },
  8: {
    short: 'Echo Vault',
    from: [],
    why: 'Try a different kind of game. Your last attempt becomes your next teammate.',
    first: 'Turn a few lines of text into a room. Give two characters one clock and record a walk.',
    bring:
      'This optional project has its own six rooms and its own progress. Try it to apply your replay skills to a different game.',
  },
  4: {
    short: 'Game feel',
    from: [1],
    why: 'Learn to make a landing feel powerful while the next piece stays responsive.',
    first:
      'Capture the cells before they vanish. Compare a frozen clear with a live one, then tune the recoil.',
    bring:
      'The supplied game handles movement. Your animation, bubbles, sound and character work can travel into battles.',
  },
  5: {
    short: 'Bot arena',
    from: [2],
    why: 'Teach seven rivals to value different opportunities on exactly the same board.',
    first: 'Distinguish two routes to the same square. Make a bot notice when the last move was a turn.',
    bring:
      'The supplied game and CPU give you legal moves. You build strategies that the arcade can put into its worker pool.',
  },
  6: {
    short: 'Modes & battles',
    from: [4, 5],
    why: 'Build a single arcade with solo races, live duels and a seven-bot battle royale.',
    first:
      'Decide who wins a race on the very last tick. Then send attacks, cancel garbage and bank rows in the Zone.',
    bring:
      'The supplied engine, rivals and effects let you focus on the rules, pacing and controls of nine games.',
  },
  7: {
    short: 'Multiplayer',
    from: [6, 3],
    why: 'Connect two real browser windows and keep a match fair even when one falls behind.',
    first: 'Send your first WebSocket message. Add a server clock, simulate lag and reconcile the two views.',
    bring:
      'The supplied battle code handles play. You write the protocol and build up to profiles, ratings, chat and match replays.',
  },
};
const order: Id[] = [1, 2, 4, 5, 6, 3, 7];
const connections: [Id, Id, string][] = [
  [1, 2, 'M50 13V24H23V37'],
  [1, 4, 'M50 13V24H77V37'],
  [2, 3, 'M23 37V50H1.4V87H23'],
  [3, 7, 'M23 87H77'],
  [2, 5, 'M23 37V63'],
  [5, 6, 'M23 63H77'],
  [4, 6, 'M77 37V63'],
  [6, 7, 'M77 63V87'],
];
function route(id: Id): Id[] {
  return [...stops[id].from.flatMap(route), id];
}

export function CourseMap({ initial, close }: { initial: Id; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { data } = useCurriculum();
  const [target, set] = useState(initial);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    dialog.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus({ preventScroll: true });
    return () => dialog.close();
  }, []);
  if (!data) return null;
  const active = new Set(route(target));
  const courses = stageProgress(data.modules);
  const here = courses.find((item) => item.stage.number === target)!;
  const info = stops[target];
  const progress = (id: Id) => {
    const drills = data.modules
      .filter((m) => m.stage === id)
      .flatMap((m) => m.items)
      .filter((i) => i.kind !== 'lesson');
    const passed = drills.filter((i) => i.status === 'passed').length;
    return { size: drills.length, passed, complete: passed === drills.length };
  };
  const drillCount = progress(target);
  const total = Array.from(active).reduce((n, id) => n + Number(id !== target && progress(id).complete), 0);
  return (
    <dialog
      className="course-map"
      ref={ref}
      aria-labelledby="course-map-title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <header>
        <h2 id="course-map-title">Course map</h2>
        <button className="icon-btn" onClick={close} aria-label="Close course map">
          <Icon name="close" />
        </button>
      </header>
      <div className="route-body">
        <div className="route-choices">
          <div className="route-plot" role="group" aria-label="Explore a course">
            <svg aria-hidden="true" className="route-lines" viewBox="0 0 100 100" preserveAspectRatio="none">
              {connections.map(([a, b, d]) => (
                <path
                  key={a + '-' + b}
                  vectorEffect="non-scaling-stroke"
                  d={d}
                  data-active={active.has(a) && active.has(b)}
                />
              ))}
            </svg>
            {order.map((id) => {
              const course = courses.find((item) => item.stage.number === id)!;
              const { size, passed, complete } = progress(id);
              return (
                <button
                  key={id}
                  title={course.stage.name}
                  aria-pressed={id === target}
                  data-related={active.has(id)}
                  onClick={() => set(id)}
                  className={'route-stop route-' + id}
                >
                  <span className="route-art">
                    <CourseIcon number={id} />
                  </span>
                  <span>
                    <strong>{stops[id].short}</strong>
                    <small>
                      {complete ? 'Built' : passed ? passed + ' / ' + size + ' drills' : size + ' drills'}
                    </small>
                  </span>
                  {complete && <Icon name="check" size={14} />}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className="route-bonus"
            title={courses.find(({ stage }) => stage.bonus)!.stage.name}
            aria-pressed={target === 8}
            onClick={() => set(8)}
          >
            <span className="route-art">
              <CourseIcon number={8} />
            </span>
            <strong>{stops[8].short}</strong>
            <span>Optional bonus</span>
          </button>
        </div>
        <section className="route-story" aria-live="polite" aria-atomic="true">
          <small>
            {here.stage.bonus && 'Optional bonus · '}
            {drillCount.passed} of {drillCount.size} drills passed
          </small>
          <h3>{here.stage.name}</h3>
          <p>{info.why}</p>
          <h4>Where you start</h4>
          <p>{info.first}</p>
          <h4>How it fits</h4>
          <p>{info.bring}</p>
          {info.from.length > 0 && (
            <p className="route-borrow">
              {total
                ? total + ' earlier ' + (total === 1 ? 'project is' : 'projects are') + ' ready in this run. '
                : ''}
              In <b>My builds → Sources</b>, you can swap in code from courses you finish.
            </p>
          )}
        </section>
      </div>
      <footer>
        <span>Start anywhere. The lines show which projects share code.</span>
        <CourseLink
          className="btn primary"
          href={'/course/' + target}
          onClick={(e) => {
            onLinkClick(e);
            if (e.defaultPrevented) close();
          }}
        >
          View course <Icon name="right" size={15} />
        </CourseLink>
      </footer>
    </dialog>
  );
}
