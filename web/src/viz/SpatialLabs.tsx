import { useState, type CSSProperties } from 'react';
import { Lab, Matrix } from './Lab';
import { PIECE_COLORS } from './GridViz';

export const figures: Record<string, string[]> = {
  T: ['.T.', 'TTT', '...'],
  S: ['.SS', 'SS.', '...'],
  L: ['..L', 'LLL', '...'],
  J: ['J..', 'JJJ', '...'],
  Z: ['ZZ.', '.ZZ', '...'],
  I: ['....', 'IIII', '....', '....'],
  O: ['OO', 'OO'],
};
type Pair = [number, number];
const point = ([r, c]: Pair) => `(${r}, ${c})`;
function turn(r: number, c: number, n: number, times: number): Pair {
  for (let count = ((times % 4) + 4) % 4; count > 0; count--) [r, c] = [c, n - 1 - r];
  return [r, c];
}

function ShapeTabs({ active, pick }: { active: string; pick: (type: string) => void }) {
  return (
    <div className="lab-actions">
      {Object.keys(figures).map((type) => (
        <button key={type} className="btn small" aria-pressed={active === type} onClick={() => pick(type)}>
          {type}
        </button>
      ))}
    </div>
  );
}

function Shape({
  type,
  turns,
  chosen,
  choose,
}: {
  type: string;
  turns: number;
  chosen: Pair;
  choose: (pair: Pair) => void;
}) {
  const rows = figures[type],
    n = rows.length;
  return (
    <div className="lab-shape" style={{ '--count': n, '--angle': turns * 90 + 'deg' } as CSSProperties}>
      {rows.flatMap((row, r) =>
        [...row].map((letter, c) => {
          const full = letter !== '.';
          const here = turn(r, c, n, turns);
          return (
            <button
              key={r + ',' + c}
              type="button"
              onClick={() => choose([r, c])}
              data-set={full}
              style={{ '--paint': PIECE_COLORS[letter] } as CSSProperties}
              aria-pressed={chosen[0] === r && chosen[1] === c}
              aria-label={`Position ${point(here)}, value ${Number(full)}`}
            >
              <span>{Number(full)}</span>
            </button>
          );
        }),
      )}
    </div>
  );
}

export function Coordinates() {
  const [type, setType] = useState('T');
  const [[r, c], choose] = useState<Pair>([0, 1]);
  const [row, setRow] = useState(2),
    [col, setCol] = useState(3);
  const shape = figures[type];
  const rows = Array.from({ length: 7 }, (_, y) =>
    Array.from({ length: 8 }, (_, x) => shape[y - row]?.[x - col] ?? '.').join(''),
  );
  const target: Pair = [r + row, c + col];
  const inside = rows[target[0]]?.[target[1]] !== undefined;
  const full = shape[r][c] !== '.';
  const letter = full ? '1' : '0';
  function change(next: string) {
    setType(next);
    choose([0, 1]);
  }
  return (
    <Lab
      title="Follow one entry into the well"
      reset={() => {
        change('T');
        setRow(2);
        setCol(3);
      }}
      result={`shape[${r}][${c}] is ${letter}. ${
        !full
          ? 'Skip it. A zero contributes no block.'
          : `Report ${point(target)}${inside ? '.' : ' even though it falls outside this view. The position still exists.'}`
      }`}
    >
      <ShapeTabs active={type} pick={change} />
      <div className="lab-pair">
        <div className="lab-options">
          <span>Pick a 1 or a 0.</span>
          <Shape type={type} turns={0} chosen={[r, c]} choose={choose} />
          <code>
            row = {row} + {r} = {row + r}
          </code>
          <code>
            col = {col} + {c} = {col + c}
          </code>
        </div>
        <div className="lab-options">
          <Matrix rows={rows} name={`Well. Target ${point(target)}`} marked={[target.join(',')]} size={29} />
          <label className="lab-slide">
            Row {row}
            <input
              aria-label="Piece row"
              type="range"
              min={0}
              max={5}
              value={row}
              onChange={(e) => setRow(+e.target.value)}
            />
          </label>
          <label className="lab-slide">
            Col {col}
            <input
              aria-label="Piece column"
              type="range"
              min={-1}
              max={6}
              value={col}
              onChange={(e) => setCol(+e.target.value)}
            />
          </label>
        </div>
      </div>
    </Lab>
  );
}

export function Rotation() {
  const [type, setType] = useState('J'),
    [turns, rotate] = useState(0);
  const [[r, c], choose] = useState<Pair>([0, 0]);
  const n = figures[type].length;
  const [row, col] = turn(r, c, n, turns);
  const clockwise = turn(row, col, n, 1),
    other = turn(row, col, n, -1);
  function change(t: string) {
    setType(t);
    rotate(0);
    choose([0, 0]);
  }
  return (
    <Lab
      title="Trace an entry through a turn"
      reset={() => change('J')}
      result={`Original index ${point([r, c])}. Now at ${point([row, col])} after ${Math.abs(turns)} quarter turn${Math.abs(turns) === 1 ? '' : 's'} net${turns < 0 ? ' to the left' : turns > 0 ? ' to the right' : ''}. The box is ${n} by ${n}, so the last index is ${n - 1}.`}
    >
      <ShapeTabs active={type} pick={change} />
      <div className="lab-pair">
        <Shape type={type} turns={turns} chosen={[r, c]} choose={choose} />
        <div className="lab-options">
          <span>Pick any entry. Follow the white border, even on a zero.</span>
          <code>
            shape[{row}][{col}] = {Number(figures[type][r][c] !== '.')}
          </code>
          <button className="btn small" onClick={() => rotate(turns + 1)}>
            Clockwise → {point(clockwise)}
          </button>
          <button className="btn small" onClick={() => rotate(turns - 1)}>
            Other way → {point(other)}
          </button>
        </div>
      </div>
    </Lab>
  );
}

export function Collision() {
  const [[r, c], set] = useState<Pair>([3, 2]);
  const [guess, predict] = useState<boolean | null>(null);
  const [box, testBox] = useState(false);
  const rows = ['#########', '#.......#', '#.......#', '#....L..#', '#....LLL#', '#########'].map((s) => [
    ...s,
  ]);
  const shape = figures.T;
  let hits = 0,
    falseHits = 0;
  const marked: string[] = [];
  for (let y = 0; y < 3; y++)
    for (let x = 0; x < 3; x++) {
      const solid = shape[y][x] !== '.';
      const overlap = rows[r + y][c + x] !== '.';
      if (!solid && !box) continue;
      if (overlap) {
        if (solid) hits++;
        else falseHits++;
      }
      if (solid || overlap) rows[r + y][c + x] = overlap ? '!' : 'T';
      if (box) marked.push([r + y, c + x].join(','));
    }
  const fits = hits === 0;
  const result =
    guess === null
      ? 'The box starts at ' +
        point([r - 1, c - 1]) +
        '. Will the T fit? The grey cells are outside the well.'
      : `${guess === fits ? 'Right. ' : ''}${fits ? 'All four blocks fit.' : `Reject it. ${hits} occupied position${hits === 1 ? ' collides.' : 's collide.'}`} ${box ? `Testing zeros as well adds ${falseHits} false hit${falseHits === 1 ? '' : 's'}.` : 'Try checking every position in the box.'}`;
  return (
    <Lab
      title="Can the T stay here?"
      result={result}
      reset={() => {
        set([3, 2]);
        predict(null);
        testBox(false);
      }}
    >
      <div className="lab-pair">
        <Matrix
          rows={rows.map((row) => row.join(''))}
          name="A proposed T, with collisions marked by crosses"
          marked={marked}
        />
        <div className="lab-options">
          <label className="lab-slide">
            Row {r - 1}
            <input
              type="range"
              min={1}
              max={3}
              value={r}
              onChange={(e) => {
                set([+e.target.value, c]);
                predict(null);
              }}
            />
          </label>
          <label className="lab-slide">
            Col {c - 1}
            <input
              type="range"
              min={0}
              max={6}
              value={c}
              onChange={(e) => {
                set([r, +e.target.value]);
                predict(null);
              }}
            />
          </label>
          <div className="lab-actions">
            {[true, false].map((ok) => (
              <button
                key={String(ok)}
                className="btn small"
                onClick={() => predict(ok)}
                aria-pressed={guess === ok}
              >
                {ok ? 'Fits' : 'Blocked'}
              </button>
            ))}
          </div>
          <label>
            <input type="checkbox" checked={box} onChange={(e) => testBox(e.target.checked)} />
            Test the zeros too
          </label>
        </div>
      </div>
    </Lab>
  );
}

const initialRows = ['....T.', '...TTT', 'JJJ...', 'IIIIII', 'SSSSSS'];
function scan(bottom: boolean, steps: number, initial: string[]) {
  const stack = initial.map((line, i) => ({ line, from: String.fromCharCode(65 + i) }));
  let index = bottom ? stack.length - 1 : 0;
  let cleared = 0;
  for (let i = 0; i < steps; i++) {
    if (!stack[index].line.includes('.')) {
      stack.splice(index, 1);
      stack.unshift({ line: '......', from: '+' });
      cleared++;
    }
    index += bottom ? -1 : 1;
  }
  return { stack, cleared, index };
}
export function Pack() {
  const [steps, seek] = useState(0);
  const [preset, pick] = useState(0);
  const cases = [
    initialRows,
    [...initialRows.slice(0, 2), 'OOOOOO', 'IIII.I', 'SSSSSS'],
    initialRows.map((s) => s.replaceAll('.', 'L')),
  ];
  const views = [scan(true, steps, cases[preset]), scan(false, steps, cases[preset])];
  const missed = views[0].stack.filter((r) => !r.line.includes('.')).map((r) => r.from);
  return (
    <Lab
      title="Catch the skipped row"
      reset={() => {
        seek(0);
        pick(0);
      }}
      result={
        steps === 0
          ? 'Both loops will splice a full row and unshift a new one. The arrow is the next index. Watch the letters on the original rows.'
          : steps === 5
            ? missed.length
              ? `The bottom-up loop missed ${missed.join(', ')}. A full row fell into the index it just left.`
              : 'Both loops succeeded with separated rows. A buggy loop can pass this test.'
            : `Next up, the left loop checks row ${views[0].stack[views[0].index].from} and the right checks ${views[1].stack[views[1].index].from}. The + marks a fresh row.`
      }
    >
      <div className="lab-actions">
        {['Adjacent', 'Separated', 'Every row'].map((label, i) => (
          <button
            key={label}
            className="btn small"
            aria-pressed={i === preset}
            onClick={() => {
              seek(0);
              pick(i);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="row-lab">
        {views.map(({ stack, cleared, index }, i) => (
          <div key={i}>
            <strong>{i ? 'Top down' : 'Bottom up'}</strong>
            <div className="scan-rows">
              {stack.map(({ line, from }, r) => (
                <div className="scan-row" key={r} data-next={index === r}>
                  <b>{index === r ? '›' : r}</b>
                  <Matrix rows={[line]} name={`Row ${from} at index ${r}`} size={28} />
                  <b>{from}</b>
                </div>
              ))}
            </div>
            <span>{cleared} cleared</span>
          </div>
        ))}
      </div>
      <div className="lab-actions">
        <button className="btn small" disabled={steps === 0} onClick={() => seek(steps - 1)}>
          Back
        </button>
        <button className="btn primary small" disabled={steps === 5} onClick={() => seek(steps + 1)}>
          Check one row
        </button>
        <button className="btn small" onClick={() => seek(5)}>
          Finish
        </button>
      </div>
    </Lab>
  );
}

const tripleBoard = ['........', '....J...', '........', 'SSSS.LLL', 'SSS..LLL', 'IIII.OOO'];
const offsets = [
  [0, 0],
  [0, 1],
  [-1, 1],
  [2, 0],
  [2, 1],
];
export function Triple() {
  const [roof, change] = useState(true),
    [index, watch] = useState(4);
  const board = tripleBoard.map((s, i) => [...(!roof && i === 1 ? '........' : s)]);
  const positions = offsets.map(([dy, dx]) =>
    [
      [1, 3],
      [2, 2],
      [2, 3],
      [3, 3],
    ].map(([r, c]) => [r + dy, c + dx]),
  );
  const wins = positions.map((cells) => cells.every(([r, c]) => board[r][c] === '.'));
  const first = wins.indexOf(true);
  const active = index;
  for (const [r, c] of positions[active]) board[r][c] = board[r][c] === '.' ? 'T' : '!';
  const full = board.filter((row) => !row.includes('.') && !row.includes('!')).length;
  return (
    <Lab
      title="What does that overhang buy you?"
      reset={() => {
        change(true);
        watch(4);
      }}
      result={`The search stops on try ${first + 1}. ${active > first ? 'You are looking at a candidate it skips. ' : active < first ? 'A cross marks each collision. ' : ''}${
        roof
          ? 'The roof blocks the easy turns, so the piece kicks down into three rows.'
          : 'An earlier turn fits above the pocket. The same button no longer gives you the triple.'
      }`}
    >
      <div className="lab-pair">
        <Matrix name="T turning left above a triple slot" rows={board.map((row) => row.join(''))} size={32} />
        <div className="lab-options">
          <label>
            <input
              type="checkbox"
              checked={roof}
              onChange={() => {
                change(!roof);
                watch(roof ? 1 : 4);
              }}
            />
            Block (1, 4) with an overhang
          </label>
          {offsets.map((offset, i) => (
            <button className="kick" key={i} onClick={() => watch(i)} aria-pressed={i === active}>
              <span>{i + 1}</span>
              <code>[{offset.join(', ')}]</code>
              <span>{i > first ? 'Skipped' : wins[i] ? 'First fit' : 'Collision'}</span>
            </button>
          ))}
          <span>
            {wins[active] ? `${full} full row${full === 1 ? '' : 's'} in this pose` : 'Cannot place here'}
          </span>
        </div>
      </div>
    </Lab>
  );
}
