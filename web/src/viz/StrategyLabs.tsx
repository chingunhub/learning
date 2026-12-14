import { useState } from 'react';
import { Lab } from './Lab';

const actions = [
  { name: 'Four', lines: 4 },
  { name: 'Empty turn', lines: 0 },
  { name: 'Spin double', lines: 2, spin: true },
  { name: 'Single', lines: 1 },
  { name: 'Perfect four', lines: 4, perfect: true },
];

export function ChainLab() {
  const [moves, setMoves] = useState<number[]>([]);
  let combo = 0;
  let hard = false;
  let total = 0;
  let equation = 'Try Four, Empty turn, Spin double. Which bonus survives the gap?';
  const ledger = moves.map((move, i) => {
    const { name, lines, spin, perfect } = actions[move];
    const base = [0, 100, 250, 450, 700][lines];
    const extra = lines > 0 ? combo * 50 : 0;
    const difficult = lines === 4 || !!spin;
    const factor = difficult && hard ? 1.5 : 1;
    const points = Math.round((base + extra + (spin ? 700 : 0)) * factor) + (perfect ? 2000 : 0);
    total += points;
    combo = lines ? combo + 1 : 0;
    if (lines) hard = difficult;
    equation = lines
      ? `(${base} for lines + ${extra} combo${spin ? ' + 700 spin' : ''}) × ${factor}${perfect ? ' + 2000 perfect' : ''} = ${points} points.`
      : `0 points. The combo resets. The previous clear is still ${hard ? 'difficult' : 'ordinary or missing'}.`;
    return (
      <li key={i}>
        <span>
          {i + 1}. {name}
        </span>
        <span>{combo} in a row</span>
        <strong>+{points}</strong>
      </li>
    );
  });
  return (
    <Lab title="Score a run at level one" result={equation} reset={() => setMoves([])}>
      <div className="lab-stats">
        <span>
          Combo<b>{combo}</b>
        </span>
        <span>
          Last clear difficult<b>{hard ? 'Yes' : 'No'}</b>
        </span>
        <span>
          Score<b>{total}</b>
        </span>
      </div>
      <div className="lab-actions">
        {actions.map(({ name }, i) => (
          <button
            className="btn small"
            key={name}
            disabled={moves.length >= 100}
            onClick={() => setMoves([...moves, i])}
          >
            {name}
          </button>
        ))}
        <button className="btn small" disabled={!moves.length} onClick={() => setMoves(moves.slice(0, -1))}>
          Undo
        </button>
      </div>
      {ledger.length > 0 && (
        <ol className="score-log" aria-label="Last four landings">
          {ledger.slice(-4)}
        </ol>
      )}
    </Lab>
  );
}

const trials = [
  { seed: 7, before: 2, after: 6 },
  { seed: 3, before: 9, after: 8 },
  { seed: 11, before: 0, after: 0 },
];
const ends = ['Limit', 'Top-out', 'No plan'];
export function TrialsLab() {
  const [statuses, set] = useState([0, 0, 0]);
  const valid = trials.filter((_, i) => statuses[i] !== 2);
  const delta = valid.reduce((n, t) => n + t.after - t.before, 0);
  const worst = valid.slice().sort((a, b) => a.after - a.before - (b.after - b.before))[0];
  const result = worst
    ? `Worst change on seed ${worst.seed}. ${statuses.filter((n) => n === 1).length} new top-outs. ${3 - valid.length} broken pairs excluded.`
    : 'No paired observations remain. A mean of zero would claim the bots tied.';
  return (
    <Lab title="Which runs count?" result={result} reset={() => set([0, 0, 0])}>
      <div className="lab-stats">
        <span>
          Paired runs<b>{valid.length} / 3</b>
        </span>
        <span>
          Mean line change<b>{valid.length ? Number((delta / valid.length).toFixed(2)) : 'Unknown'}</b>
        </span>
      </div>
      <div>
        {trials.map(({ seed, before, after }, i) => (
          <div className="trial-row" key={seed}>
            <span>Seed {seed}</span>
            <div className="trial-bars">
              {[before, after].map((n, j) => (
                <div key={j} style={{ width: n * 8 + '%' }}>
                  <b>{n}</b>
                </div>
              ))}
            </div>
            <strong>{statuses[i] === 2 ? 'Skip' : (after > before ? '+' : '') + (after - before)}</strong>
            <select
              aria-label={'Revised run on seed ' + seed}
              value={statuses[i]}
              onChange={(e) => set(statuses.map((v, k) => (k === i ? Number(e.target.value) : v)))}
            >
              {ends.map((title, n) => (
                <option value={n} key={title}>
                  {title}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
    </Lab>
  );
}

const full = 'RRR.R';
export function RewindLab() {
  const [track, setTrack] = useState(full);
  const [time, setTime] = useState(3);
  const prefix = track.slice(0, time);
  const path = (tape: string) =>
    [...tape.slice(0, time)].reduce(
      (cell, cmd) => Math.min(8, Math.max(0, cell + (cmd === 'R' ? 1 : cmd === 'L' ? -1 : 0))),
      4,
    );
  const echo = path('LLL');
  const player = path(track);
  const result =
    time === track.length
      ? `At the tip. The live recording contains ${time} commands. The sealed LLL is still intact.`
      : `Reading “${prefix || 'empty'}” at beat ${time}. The remaining “${track.slice(time)}” is safe until you commit a branch.`;
  return (
    <Lab
      title="Inspect a past beat"
      result={result}
      reset={() => {
        setTime(3);
        setTrack(full);
      }}
    >
      <div className="tape-room">
        {Array.from({ length: 9 }, (_, cell) => (
          <div key={cell} className={'tape-cell' + (cell === 4 ? ' start' : '')}>
            {echo === cell && <i role="img" aria-label="Echo" title="Echo" />}
            {player === cell && <b role="img" aria-label="You" title="You" />}
          </div>
        ))}
      </div>
      <div className="tape">
        <span>Echo</span>
        {[...'LLL'].map((cmd, i) => (
          <span data-read={i < time} key={i}>
            {cmd}
          </span>
        ))}
      </div>
      <div className="tape">
        <span>You</span>
        {[...track].map((cmd, i) => (
          <span data-read={i < time} key={i}>
            {cmd}
          </span>
        ))}
      </div>
      <label className="beat-scrub">
        Beat {time}
        <input
          type="range"
          min={0}
          max={track.length}
          value={time}
          onChange={(e) => setTime(Number(e.target.value))}
        />
      </label>
      <div className="lab-actions">
        <button
          className="btn small primary"
          disabled={time === track.length}
          onClick={() => setTrack(prefix)}
        >
          Keep prefix
        </button>
        {['L', '.', 'R'].map((cmd, i) => (
          <button
            className="btn small"
            key={cmd}
            disabled={time !== track.length || time >= 7}
            onClick={() => {
              setTrack(prefix + cmd);
              setTime(time + 1);
            }}
          >
            {['Left', 'Wait', 'Right'][i]}
          </button>
        ))}
      </div>
    </Lab>
  );
}
