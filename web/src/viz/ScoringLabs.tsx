import { useState } from 'react';
import { Lab, Matrix } from './Lab';
import { Choices, Range } from './LabWidgets';

const prices = [0, 100, 250, 450, 700];
const schedules = [[1, 1, 1, 1], [1, 1, 0, 1, 1], [2, 2], [4]];
export function Prices() {
  const [bonus, tune] = useState(50),
    [which, pick] = useState(0);
  const results = schedules.map((series) => {
    let combo = 0,
      base = 0,
      extra = 0;
    const log = series.map((rows) => {
      const tip = rows > 0 ? combo * bonus : 0;
      const before = combo;
      base += prices[rows];
      extra += tip;
      combo = rows ? combo + 1 : 0;
      return { before, rows, tip };
    });
    return { base, extra, total: base + extra, log };
  });
  const { log, base, extra } = results[which];
  const max = Math.max(...results.map((t) => t.total));
  const delta = results[0].total - results[3].total;
  return (
    <Lab
      title="Same four lines, different incentives"
      reset={() => {
        tune(50);
        pick(0);
      }}
      result={`Four consecutive singles ${!delta ? 'tie the quad.' : delta > 0 ? `beat the quad by ${delta}.` : `trail the quad by ${-delta}.`} Your selected run earned ${base} in line points and ${extra} in combo bonuses. Drop points are excluded.`}
    >
      <Range label="Bonus per link" value={bonus} step={5} max={100} onChange={tune} unit=" pts" />
      <div className="earning">
        {results.map(({ base, extra, total }, i) => (
          <button key={i} aria-pressed={i === which} onClick={() => pick(i)}>
            <span>{schedules[i].join(' · ')}</span>
            <span>
              <i style={{ width: (base / max) * 100 + '%' }} />
              <i style={{ width: (extra / max) * 100 + '%' }} />
            </span>
            <b>{total}</b>
          </button>
        ))}
      </div>
      <div className="payout">
        {log.map(({ before, rows, tip }, i) => (
          <div key={i}>
            <span>{rows ? `${rows} row${rows > 1 ? 's' : ''}` : 'Miss'}</span>
            <span>{rows ? `${bonus} × ${before}` : 'reset'}</span>
            <b>+{tip}</b>
          </div>
        ))}
      </div>
    </Lab>
  );
}

const probes = [
  { label: 'Left', dr: 0, dc: -1 },
  { label: 'Right', dr: 0, dc: 1 },
  { label: 'Up', dr: -1, dc: 0 },
];
function InspectSpin({ advanced }: { advanced: boolean }) {
  const [roof, setRoof] = useState(!advanced),
    [side, open] = useState(false);
  const [action, setAction] = useState(0),
    [test, setTest] = useState(3);
  const cells = [
    [2, 3],
    [2, 4],
    [2, 5],
    [3, 4],
  ];
  const rows = [
    '........',
    roof ? '.....SS.' : '......S.',
    side ? 'JJJ....L' : 'JJJ...LL',
    side ? 'JJJJ..LL' : 'JJJJ.LLL',
  ].map((r) => [...r]);
  const blocked = probes.map(({ dr, dc }) => cells.some(([r, c]) => rows[r + dr][c + dc] !== '.'));
  const { dr, dc } = probes[test] ?? { dr: 0, dc: 0 };
  for (const [r, c] of cells) rows[r + dr][c + dc] = rows[r + dr][c + dc] !== '.' ? '!' : 'T';
  const turned = action !== 3;
  const wedged = blocked.every(Boolean);
  const mini = advanced && action === 0 && !blocked[2] && blocked[0] && blocked[1];
  const result = !turned
    ? 'No spin. A successful shift or fall erased the turn.'
    : wedged
      ? `${advanced ? 'Full spin' : 'Spin'}. All three directions are blocked. ${action === 1 ? 'A refused move changes nothing.' : action === 2 ? 'A drop of zero rows leaves the turn intact.' : 'The last movement was a turn.'}`
      : mini
        ? 'Mini. Both sides are blocked. There is room above and the turn needed a kick.'
        : `No spin. ${side ? 'The piece can slide to the right.' : advanced ? 'The piece can rise and the last turn used no kick.' : 'The piece could escape upwards.'}`;
  return (
    <Lab
      title={advanced ? 'The same grid can pay two ways' : 'Test three escape routes'}
      reset={() => {
        setRoof(!advanced);
        open(false);
        setAction(0);
        setTest(3);
      }}
      result={result}
    >
      <div className="lab-pair">
        <div className="lab-options">
          <Matrix
            rows={rows.map((r) => r.join(''))}
            name="T under the overhang. Crosses mark overlaps."
            size={32}
          />
          <Choices
            options={['Left', 'Right', 'Up', 'At lock']}
            current={test}
            select={setTest}
            label="Test a position"
          />
        </div>
        <div className="lab-options">
          <label>
            <input type="checkbox" checked={roof} onChange={() => setRoof(!roof)} />
            Add an overhang
          </label>
          <label>
            <input type="checkbox" checked={side} onChange={() => open(!side)} />
            Open the right wall
          </label>
          <label>
            History before lock
            <select value={action} onChange={(e) => setAction(+e.target.value)}>
              <option value={0}>Turn with a kick</option>
              <option value={1}>Turn in place, refused move</option>
              <option value={2}>Turn in place, zero drop</option>
              <option value={3}>Kicked turn, then fall</option>
            </select>
          </label>
          <code>lastTurn = {String(turned)}</code>
          {advanced && <code>lastKicked = {String(action === 0 || action === 3)}</code>}
        </div>
      </div>
      <div className="lab-stats">
        {probes.map(({ label }, i) => (
          <span key={label}>
            {label}
            <b>{blocked[i] ? 'Blocked' : 'Free'}</b>
          </span>
        ))}
      </div>
    </Lab>
  );
}
export function Wedge() {
  return <InspectSpin advanced={false} />;
}
export function Mini() {
  return <InspectSpin advanced />;
}

export function Curve() {
  const [factor, set] = useState(80),
    [lines, select] = useState(8);
  const level = Math.floor(lines / 10) + 1,
    next = Math.floor((lines + 2) / 10) + 1;
  const tick = (l: number) => Math.max(50, Math.round(500 * (factor / 100) ** (l - 1)));
  const dots = Array.from({ length: 21 }, (_, i) => [16 + 23 * i, 168 - 0.29 * tick(i + 1)]);
  const [x, y] = dots[level - 1];
  return (
    <Lab
      title="Retune the speed curve"
      reset={() => {
        set(80);
        select(8);
      }}
      result={`A double now pays 250 × ${level} = ${250 * level} points before combos. ${lines + 2} lines puts you on level ${next}. Your next piece spends ${tick(next)} ms per row.${tick(next) === 50 ? ' You reached the speed limit.' : ''}`}
    >
      <svg
        viewBox="0 0 493 190"
        className="curve-lab"
        role="img"
        aria-label={`Fall interval starts at 500 ms and approaches a minimum of 50. Level ${level} takes ${tick(level)} ms.`}
      >
        <path d="M16 23H477M16 153.5H477" stroke="currentColor" opacity=".35" strokeDasharray="4 5" />
        <polyline
          points={dots.map((p) => p.join(',')).join(' ')}
          fill="none"
          stroke="var(--forge)"
          strokeWidth={3}
        />
        {dots.map(([px, py], i) => (
          <circle key={i} cx={px} cy={py} r="3.5" fill="var(--forge)" />
        ))}
        <circle cx={x} cy={y} r="7" strokeWidth={3} stroke="var(--forge)" fill="var(--bg-elev)" />
        <g fill="currentColor" fontSize={15}>
          <text x={5} y={182}>
            Level 1
          </text>
          <text x={240} y={182} textAnchor="middle">
            11
          </text>
          <text x={482} y={182} textAnchor="end">
            21
          </text>
          <text x={475} y={17} textAnchor="end">
            500 ms
          </text>
          <text x={475} y={137} textAnchor="end">
            50 ms
          </text>
        </g>
      </svg>
      <div className="lab-stats">
        <span>
          Level<b>{level}</b>
        </span>
        <span>
          Per row<b>{tick(level)} ms</b>
        </span>
        <span>
          Rows / s<b>{(1000 / tick(level)).toFixed(1)}</b>
        </span>
      </div>
      <Range label="Lines" max={199} value={lines} onChange={select} />
      <Range
        label="Speed factor"
        min={65}
        max={95}
        value={factor}
        onChange={set}
        readout={(factor / 100).toFixed(2)}
      />
    </Lab>
  );
}

const start = {
  state: 'title',
  right: false,
  col: 3,
  log: 'Try holding right, pausing and releasing right before you resume.',
};
export function Gate() {
  const [g, set] = useState(start);
  const [fault, breakIt] = useState(false);
  function act(key: string) {
    const play = g.state === 'playing';
    const pause = g.state === 'paused';
    const record = { ...g, log: `${key} is ignored in ${g.state}.` };
    if (key === 'Enter' && !play && !pause)
      Object.assign(record, start, {
        state: 'playing',
        log: 'Ready. The same game object now holds a fresh run.',
      });
    if (key === 'Pause' && (play || pause))
      Object.assign(record, {
        state: play ? 'paused' : 'playing',
        log: play
          ? 'Gravity and repeat stop. Release the key while paused.'
          : 'Resumed. Try a tick to check for a stuck direction.',
      });
    if (key === 'Press →' && play && !g.right)
      Object.assign(record, {
        right: true,
        col: Math.min(7, g.col + 1),
        log: 'One tap. The direction stays held until a keyup.',
      });
    if (key === 'Release →') {
      if (!fault || play)
        Object.assign(record, { right: false, log: 'Release reached the game. No direction is held.' });
      else record.log = 'The faulty gate swallowed keyup. Resume and tick to see the stuck key.';
    }
    if (key === 'Tick' && play)
      Object.assign(record, {
        col: Math.min(7, g.col + Number(g.right)),
        log: g.right ? 'A repeat tick moved right or met the wall.' : 'No movement. The key is up.',
      });
    if (key === 'Top out' && play)
      Object.assign(record, { state: 'over', log: 'Top out. Try Enter to refill the object.' });
    set(record);
  }
  return (
    <Lab
      title="Find the stuck key"
      result={g.log}
      reset={() => {
        set(start);
        breakIt(false);
      }}
    >
      <div className="gate-states">
        {['title', 'playing', 'paused', 'over'].map((s) => (
          <span key={s} data-current={g.state === s}>
            {s}
          </span>
        ))}
      </div>
      <div className="lab-pair">
        <div className="lab-options">
          <Matrix
            name="T in the input simulator"
            rows={[
              '.'.repeat(g.col + 1) + 'T' + '.'.repeat(8 - g.col),
              '.'.repeat(g.col) + 'TTT' + '.'.repeat(7 - g.col),
            ]}
          />
          <code>right = {String(g.right)}</code>
        </div>
        <div className="lab-options">
          <div className="lab-actions">
            {['Enter', 'Press →', 'Pause', 'Release →', 'Tick', 'Top out'].map((k) => (
              <button key={k} className="btn small" onClick={() => act(k)}>
                {k}
              </button>
            ))}
          </div>
          <label>
            <input type="checkbox" checked={fault} onChange={() => breakIt(!fault)} />
            Also block releases during pause
          </label>
        </div>
      </div>
    </Lab>
  );
}
