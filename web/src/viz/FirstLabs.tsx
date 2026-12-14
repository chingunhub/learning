import { useState } from 'react';
import { Lab, Matrix, Meter } from './Lab';

type Cell = [number, number];

export function RowLab() {
  const [writes, setWrites] = useState<Cell[]>([[0, 1]]);
  // Rebuild both grids with the same writes. The bug here is the one on the page.
  const shared = new Array(3).fill(new Array(4).fill(0)) as number[][];
  const separate = Array.from({ length: 3 }, () => new Array<number>(4).fill(0));
  for (const [row, col] of writes) shared[row][col] = separate[row][col] = 7;
  const last = writes.at(-1);
  const address = last ? `grid[${last[0]}][${last[1]}] = 7` : '';
  const result = last
    ? `${address}. All three names on the left refer to the very same row. On the right this write touches only row ${last[0]}.`
    : 'Choose any cell. Both grids will run the same assignment.';
  return (
    <Lab title="Write into both grids" reset={() => setWrites([])} result={result}>
      <div className="row-lab">
        {[shared, separate].map((grid, i) => (
          <div key={i}>
            <code>{i ? 'push(newRow)' : 'fill(row)'}</code>
            <Matrix
              rows={grid.map((a) => a.map((v) => (v === 7 ? 'T' : '.')).join(''))}
              name={i ? 'Separate rows' : 'Shared row'}
              marked={
                last ? grid.flatMap((row, r) => (row === grid[last[0]] ? [r + ',' + last[1]] : [])) : []
              }
              press={(r, c) => setWrites([...writes.filter(([y, x]) => y !== r || x !== c), [r, c]])}
            />
            <span>
              grid[0] === grid[1] <b>{String(grid[0] === grid[1])}</b>
            </span>
          </div>
        ))}
      </div>
    </Lab>
  );
}

const cases = [
  { title: 'Open air', row: 2, blocks: [] },
  { title: 'On the floor', row: 4, blocks: [] },
  { title: 'Fork', row: 3, blocks: [[4, 3]] },
  { title: 'Trapped', row: 4, blocks: [[2, 3]] },
];
const kicks = [
  [0, 0],
  [0, -1],
  [0, 1],
  [-1, 0],
];
const right = [
  [-1, 0],
  [0, 0],
  [0, 1],
  [1, 0],
];
export function KickLab() {
  const [which, setWhich] = useState(2);
  const [swap, setSwap] = useState(false);
  const [at, setAt] = useState<number | null>(null);
  const { row, blocks } = cases[which];
  const order = swap ? [0, 2, 1, 3] : [0, 1, 2, 3];
  const board = Array.from({ length: 6 }, (_, r) => [...(r === 5 ? '#######' : '#.....#')]);
  for (const [r, c] of blocks) board[r][c] = '#';
  const trials = order.map((i) => {
    const [dy, dx] = kicks[i];
    const cells = right.map(([y, x]) => [row + dy + y, 3 + dx + x]);
    return { cells, fits: cells.every(([r, c]) => board[r][c] === '.') };
  });
  const win = trials.findIndex((trial) => trial.fits);
  const cells =
    at === null
      ? [
          [row - 1, 3],
          [row, 2],
          [row, 3],
          [row, 4],
        ]
      : trials[at].cells;
  for (const [r, c] of cells) board[r][c] = board[r][c] === '.' ? 'T' : '!';
  const result =
    at === null
      ? 'Before the turn. Inspect a candidate or run the search to see which one wins.'
      : `Try ${at + 1} [${kicks[order[at]].join(', ')}]. ` +
        (win === at
          ? 'First fit. Commit this pose and stop.'
          : win >= 0 && at > win
            ? `The loop already stopped at try ${win + 1}. This is a possible test the game skips.`
            : at === 3
              ? 'All four collide. Keep the original piece.'
              : 'The marked cell hits something. Try the next offset from the original position.');
  return (
    <Lab
      title="Which kick wins?"
      result={result}
      reset={() => {
        setWhich(2);
        setSwap(false);
        setAt(null);
      }}
    >
      <div className="lab-actions">
        {cases.map(({ title }, i) => (
          <button
            key={title}
            className="btn small"
            aria-pressed={i === which}
            onClick={() => {
              setAt(null);
              setWhich(i);
            }}
          >
            {title}
          </button>
        ))}
      </div>
      <div className="lab-pair">
        <Matrix name={result} rows={board.map((row) => row.join(''))} />
        <div className="lab-options">
          <label>
            <input
              type="checkbox"
              checked={swap}
              onChange={() => {
                setAt(null);
                setSwap(!swap);
              }}
            />{' '}
            Try right before left
          </label>
          {order.map((k, i) => (
            <button key={k} className="kick" onClick={() => setAt(i)} aria-pressed={at === i}>
              <span>{i + 1}</span>
              <code>[{kicks[k].join(', ')}]</code>
              <span>
                {at !== null && at >= i
                  ? win >= 0 && win < i
                    ? 'Skipped'
                    : trials[i].fits
                      ? 'Fits'
                      : 'Blocked'
                  : ''}
              </span>
            </button>
          ))}
          <button className="btn primary small" onClick={() => setAt(win < 0 ? 3 : win)}>
            Run search
          </button>
        </div>
      </div>
    </Lab>
  );
}

const touchdown = {
  row: 2,
  col: 2,
  drop: 0,
  lock: 400,
  resets: 0,
  done: false,
  note: 'One tenth of a second left. Slide right once. Where will the next 100 ms go?',
};
export function LockLab() {
  const [g, set] = useState(touchdown);
  const floor = (x: number) => (x <= 2 ? 2 : 4);
  const resting = g.row === floor(g.col);
  function move(by: number) {
    const col = g.col + by;
    if (col < 0 || col > 5 || g.row > floor(col)) {
      set({ ...g, note: 'Blocked. A refused move leaves the timers and the reset count alone.' });
      return;
    }
    const restart = g.lock > 0 && g.resets < 15;
    set({
      ...g,
      col,
      lock: restart ? 0 : g.lock,
      resets: g.resets + Number(restart),
      note:
        g.row < floor(col)
          ? 'Off the ledge. Time goes to gravity on the next update.'
          : restart
            ? 'You moved during the wait. Spend one reset to start it again.'
            : 'The piece moves. No reset was spent.',
    });
  }
  function tick() {
    if (resting) {
      const lock = g.lock + 100;
      set({
        ...g,
        lock,
        drop: 0,
        done: lock >= 500,
        note:
          lock >= 500
            ? 'Locked. A new piece would start here with both timers at zero.'
            : 'The piece cannot move down. Advance only the lock timer.',
      });
    } else {
      const drop = g.drop + 100;
      set({
        ...g,
        drop: drop % 500,
        lock: 0,
        row: g.row + Number(drop >= 500),
        note:
          drop < 500
            ? 'Only the drop timer runs in the air.'
            : 'Gravity paid for one row. Check for a landing again on the next update.',
      });
    }
  }
  const rows = ['.......', '.......', '.......', '.......', '###....', '###....'].map((row, r) =>
    [...row]
      .map((cell, c) =>
        r >= g.row && r < g.row + 2 && c >= g.col && c < g.col + 2 ? (g.done ? '#' : 'O') : cell,
      )
      .join(''),
  );
  return (
    <Lab title="Slide off a ledge" reset={() => set(touchdown)} result={g.note}>
      <div className="lab-pair">
        <Matrix
          rows={rows}
          name={`Square at ${g.row}, ${g.col}. ${g.done ? 'Locked' : resting ? 'Resting' : 'Falling'}`}
        />
        <div className="lab-options">
          <strong>
            {g.done ? 'Locked' : resting ? 'Resting' : 'Falling'} · {g.resets} / 15 resets
          </strong>
          <Meter label="Drop" value={g.drop} max={500} />
          <Meter label="Lock" value={g.lock} max={500} />
          <div className="lab-actions">
            <button disabled={g.done} onClick={() => move(-1)} className="btn small">
              Left
            </button>
            <button disabled={g.done} onClick={() => move(1)} className="btn small">
              Right
            </button>
            <button disabled={g.done} onClick={tick} className="btn small primary">
              +100 ms
            </button>
          </div>
        </div>
      </div>
    </Lab>
  );
}

export function CornerLab() {
  const [mask, set] = useState(3);
  const points = [
    [32, 32],
    [168, 32],
    [32, 168],
    [168, 168],
  ];
  const links = [
    [0, 1],
    [0, 2],
    [1, 3],
    [2, 3],
  ];
  const colors = ['#68bdfa', '#ef8a54', '#53deb2', '#c39cf7'];
  const lit = (i: number) => (mask & (2 ** i)) !== 0;
  const addends = colors.flatMap((_, i) => (lit(i) ? [2 ** i] : []));
  const pair = [6, 9].includes(mask);
  const result = `Mask ${mask}. ${pair ? 'Diagonal neighbours stay separate. The centre is open.' : mask === 15 ? 'The entire patch is inside the film.' : mask === 0 ? 'No film here.' : addends.length === 1 ? 'A single quarter circle enters this patch.' : 'The film connects each pair that shares a side.'}`;
  return (
    <Lab title="Four corners, sixteen shapes" reset={() => set(3)} result={result}>
      <div className="lab-pair">
        <div className="corner-box">
          <svg viewBox="0 0 200 200" width="100%" role="img" aria-label={result}>
            <rect width={200} height={200} rx={10} fill="#121931" />
            {mask === 15 && <rect x={32} y={32} width={136} height={136} fill="#73cfff" />}
            {links.map(
              ([a, b]) =>
                lit(a) &&
                lit(b) && (
                  <line
                    key={a + '-' + b}
                    x1={points[a][0]}
                    x2={points[b][0]}
                    y1={points[a][1]}
                    y2={points[b][1]}
                    stroke="#73cfff"
                    strokeWidth={100}
                  />
                ),
            )}
            {points.map(([x, y], i) => lit(i) && <circle key={i} cx={x} cy={y} r={66} fill="#73cfff" />)}
            <rect x={32} y={32} width={136} height={136} fill="none" stroke="white" strokeDasharray="5 4" />
          </svg>
          {points.map(([x, y], i) => (
            <button
              key={i}
              style={{ left: x / 2 + '%', top: y / 2 + '%', background: lit(i) ? colors[i] : '#26314c' }}
              aria-pressed={lit(i)}
              aria-label={['Top left', 'Top right', 'Bottom left', 'Bottom right'][i]}
              onClick={() => set(mask ^ (2 ** i))}
            >
              {2 ** i}
            </button>
          ))}
        </div>
        <div className="lab-options">
          <strong>
            {addends.join(' + ') || 'Empty'} = {mask}
          </strong>
          <span>The dashed square is the tile between the centres. Toggle the four corners.</span>
          <div className="lab-actions">
            <button className="btn small" onClick={() => set(9)}>
              Diagonal
            </button>
            <button className="btn small" onClick={() => set(15)}>
              Fill
            </button>
            <button className="btn small" onClick={() => set(0)}>
              Clear
            </button>
          </div>
        </div>
      </div>
    </Lab>
  );
}
