import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Icon } from '../components/Icon';
import { cast } from '../components/Mascot';
import { PIECE_COLORS } from './GridViz';
import { Choices } from './LabWidgets';
import { compareTurns, faces, metrics, replayTurns, type Picture, type Rematches } from './rematchModel';
import data from './rematches.json?raw';

const study: Rematches = JSON.parse(data);
const names = faces.map((face) => cast[face].name);
const stages = ['Before', 'Landing', 'After'];
const defaults = [2, 0, 1, 0];
const priorities = [0, 2, 1, 1];

function describe(frame: Picture | undefined, stage: number) {
  if (!frame) return 'Out';
  const [piece, , held, spin] = frame.landing;
  const count = frame.rows.length;
  if (!stage) return (held ? 'Hold → ' : 'Next · ') + piece;
  if (frame.perfect) return 'Perfect clear';
  const action = spin === 'full' ? piece + '-spin' : spin === 'mini' ? 'Mini ' + piece : piece;
  if (!count) return action + (spin === 'none' ? ' placed' : '');
  return action + ' ' + ['', 'single', 'double', 'triple', 'four'][count];
}

function Well({
  side,
  frames,
  turn,
  stage,
  metric,
  height,
}: {
  side: string;
  frames: Picture[];
  turn: number;
  stage: number;
  metric: number;
  height: number;
}) {
  const pattern = useId();
  const frame = frames[turn];
  const picture = frame ?? frames.at(-1)!;
  const [piece, cells] = picture.landing;
  const board = !frame || stage === 2 ? picture.after : picture.before;
  const landing = frame && stage === 1;
  const note = describe(frame, stage);
  const amount = frame && !stage ? (frames[turn - 1]?.totals[metric] ?? 0) : picture.totals[metric];
  const rowNote = landing && frame.rows.length ? '. Full rows ' + frame.rows.join(', ') : '';
  return (
    <div className="take-board" style={{ maxWidth: Math.floor(2500 / height) + 'px' }}>
      <strong>
        {side} <b title={metrics[metric]}>{amount}</b>
      </strong>
      <svg
        viewBox={'0 ' + (20 - height) * 12 + ' 120 ' + height * 12}
        role="img"
        aria-label={side + ' · ' + note + '. ' + metrics[metric] + ' so far ' + amount + rowNote}
      >
        <defs>
          <pattern id={pattern} width="12" height="12" patternUnits="userSpaceOnUse">
            <path d="M12 0H0V12" stroke="#354057" strokeWidth=".85" fill="none" />
          </pattern>
        </defs>
        <rect width="120" height="240" fill={'url(#' + pattern + ')'} />
        {[...board].map((cell, i) => {
          const fresh = landing && cells.includes(i);
          if (cell === '.' && !fresh) return null;
          return (
            <rect
              key={i}
              x={(i % 10) * 12 + 0.6}
              y={Math.floor(i / 10) * 12 + 0.6}
              width="10.8"
              height="10.8"
              rx={fresh ? 2.6 : 1.5}
              fill={PIECE_COLORS[fresh ? piece : cell]}
              stroke={fresh ? '#fff' : 'none'}
              strokeWidth="1.45"
              opacity={landing && !fresh && !picture.rows.includes(Math.floor(i / 10)) ? 0.66 : 1}
            />
          );
        })}
        {landing &&
          picture.rows.map((r) => (
            <path
              key={r}
              stroke="#fff"
              strokeWidth="1.15"
              d={'M1 ' + (r * 12 + 0.6) + 'h118v10.8H1z'}
              fill="#ffffff22"
            />
          ))}
      </svg>
      <span>{note}</span>
    </div>
  );
}

type StudyPair = Rematches['master'][number];
function Turns({
  pair,
  seed,
  metric,
  report,
}: {
  pair: StudyPair;
  seed: number;
  metric: number;
  report: (s: string) => void;
}) {
  const { sides, height, length, split, marks, first } = useMemo(
    () => compareTurns(pair, metric),
    [pair, metric],
  );
  const [turn, go] = useState(first);
  const [stage, show] = useState(1);
  const [playing, play] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const clear = sides.some((s) => s[turn]?.rows.length);
  const next = marks.find((i) => i > turn) ?? marks[0];
  const jump = (at: number) => {
    play(false);
    go(at);
    show(1);
  };
  const point = 'Seed ' + seed + ' · Turn ' + (turn + 1) + ' of ' + length;
  const text =
    point +
    ' · ' +
    stages[stage] +
    '. Original ‒ ' +
    describe(sides[0][turn], stage) +
    '. Revised ‒ ' +
    describe(sides[1][turn], stage) +
    '.';
  useEffect(() => report(text), [text, report]);
  useEffect(() => {
    if (!playing) return;
    const element = host.current!;
    const owner = element.ownerDocument.defaultView!;
    const timer = owner.setTimeout(
      () => {
        if (!element.getClientRects().length || element.ownerDocument.hidden) {
          play(false);
          return;
        }
        if (stage === 1 && clear) show(2);
        else if (turn + 1 >= length) play(false);
        else {
          go(turn + 1);
          show(1);
        }
      },
      stage === 2 ? 320 : clear ? 720 : 440,
    );
    return () => owner.clearTimeout(timer);
  }, [turn, stage, playing, clear, length]);
  return (
    <div ref={host} className="take-pair" role="group" aria-label="Recorded turns">
      <Well side="Original" frames={sides[0]} turn={turn} stage={stage} metric={metric} height={height} />
      <div className="take-scan">
        <strong>
          Seed {seed}{' '}
          <span>
            Turn {turn + 1} / {length}
          </span>
        </strong>
        <Choices
          label="Landing stage"
          options={stages}
          current={stage}
          select={(n) => {
            play(false);
            show(n);
          }}
        />
        <div className="take-track">
          <div aria-hidden="true">
            {marks.map((i) => (
              <i key={i} style={{ left: (i / (length - 1)) * 100 + '%' }} />
            ))}
          </div>
          <input
            aria-label="Replay turn"
            type="range"
            min={1}
            max={length}
            value={turn + 1}
            aria-valuetext={point}
            onChange={(e) => jump(+e.currentTarget.value - 1)}
          />
        </div>
        <div className="lab-actions">
          <button
            className="btn small"
            type="button"
            aria-label="Previous turn"
            disabled={!turn}
            onClick={() => jump(turn - 1)}
          >
            <Icon name="back" size={16} />
          </button>
          <button
            className="btn primary small"
            type="button"
            aria-label={playing ? 'Pause replay' : 'Play replay'}
            onClick={() => {
              if (!playing) {
                if (turn === length - 1) go(0);
                show(1);
              }
              play(!playing);
            }}
          >
            <Icon name={playing ? 'pause' : 'play'} size={14} />
            {playing ? 'Pause' : 'Play'}
          </button>
          <button
            className="btn small"
            type="button"
            aria-label="Next turn"
            disabled={turn === length - 1}
            onClick={() => jump(turn + 1)}
          >
            <Icon name="next" size={16} />
          </button>
        </div>
        <div className="take-jumps">
          {split >= 0 ? (
            <button className="btn small" type="button" onClick={() => jump(split)}>
              First split · {split + 1}
            </button>
          ) : (
            <span>Same landings</span>
          )}
          {marks.length ? (
            <button className="btn small" type="button" onClick={() => jump(next)}>
              Highlight · {next + 1}
            </button>
          ) : (
            <span>No highlights</span>
          )}
        </div>
      </div>
      <Well side="Revised" frames={sides[1]} turn={turn} stage={stage} metric={metric} height={height} />
    </div>
  );
}

export default function RematchPlayer({ report }: { report: (s: string) => void }) {
  const [bot, choose] = useState(0);
  const [metric, compare] = useState(priorities[0]);
  const [pos, pick] = useState(defaults[0]);
  const [turn, describeTurn] = useState('');
  const games = study[faces[bot]];
  const scores = useMemo(
    () => games.map((pair) => pair.map((side) => replayTurns(side).at(-1)!.totals)),
    [games],
  );
  const pairs = scores.map(([a, b]) => [a[metric], b[metric]]);
  const total = pairs.reduce(([a, b], [x, y]) => [a + x, b + y], [0, 0]);
  const up = pairs.filter(([a, b]) => a < b).length;
  const down = pairs.filter(([a, b]) => a > b).length;
  const [a, b] = pairs[pos];
  const outcome =
    names[bot] +
    ' · ' +
    metrics[metric] +
    ' at finish ' +
    a +
    ' → ' +
    b +
    '. Better on ' +
    up +
    ' seeds, tied on ' +
    (pairs.length - up - down) +
    ' and worse on ' +
    down +
    '.';
  useEffect(() => report(turn + ' ' + outcome), [report, turn, outcome]);
  function start(n: number) {
    choose(n);
    compare(priorities[n]);
    pick(defaults[n]);
  }
  function move(e: KeyboardEvent<HTMLDivElement>) {
    const rack = e.currentTarget;
    const cols = getComputedStyle(rack).gridTemplateColumns.split(' ').length;
    const keys: Record<string, number> = {
      ArrowRight: pos + 1,
      ArrowLeft: pos - 1,
      ArrowUp: pos - cols,
      ArrowDown: pos + cols,
      Home: 0,
      End: pairs.length - 1,
    };
    if (!Object.hasOwn(keys, e.key)) return;
    e.preventDefault();
    const at = Math.max(0, Math.min(pairs.length - 1, keys[e.key]));
    pick(at);
    rack.querySelectorAll('button')[at]?.focus();
  }
  return (
    <>
      <div className="take-options">
        <Choices options={names} current={bot} select={start} label="Bot" />
        <div className="lab-actions">
          <select aria-label="Study measure" value={metric} onChange={(e) => compare(+e.target.value)}>
            {metrics.map((name, i) => (
              <option key={name} value={i}>
                {name}
              </option>
            ))}
          </select>
          <span>
            {metric === 3 || metric === 4 ? 'Sum of peaks' : 'Total'}{' '}
            <b>
              {total[0]} → {total[1]}
            </b>
          </span>
        </div>
      </div>
      <div
        className="seed-picks"
        role="group"
        aria-label="Revision minus original on each seed"
        onKeyDown={move}
      >
        {pairs.map(([x, y], i) => {
          const change = y - x;
          return (
            <button
              key={i}
              type="button"
              tabIndex={pos === i ? 0 : -1}
              aria-pressed={pos === i}
              onClick={() => pick(i)}
              aria-description={'Seed ' + (101 + i) + ', original ' + x + ', revised ' + y}
              data-score={Math.sign(change)}
            >
              <span>{101 + i}</span>{' '}
              <b>
                {change > 0 ? '+' : ''}
                {change}
              </b>
            </button>
          );
        })}
      </div>
      <span className="lab-count">Pick a seed to replay. Each tile shows revised minus original.</span>
      <Turns
        key={[bot, metric, pos].join('-')}
        pair={games[pos]}
        seed={pos + 101}
        metric={metric}
        report={describeTurn}
      />
    </>
  );
}
