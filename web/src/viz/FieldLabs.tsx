import { lazy, useState } from 'react';
import { Lab, Matrix } from './Lab';
import { Choices, Range, Steps } from './LabWidgets';
import { Mascot } from '../components/Mascot';
import { Feature } from '../components/Feature';

const blanks = '..........';
const pockets = [
  ['....Z.....', blanks, '####.#####', '###..#####', '####.#####'],
  [blanks, blanks, '...Z......', '###...####', '####.#####'],
];

export function SpinPockets() {
  const [kind, mode] = useState(0),
    [side, flip] = useState(0),
    [rows, save] = useState(pockets[0]);
  function start(k = 0, s = 0) {
    save(pockets[k]);
    mode(k);
    flip(s);
  }
  const special = kind
    ? [
        [4, 4],
        [3, 3],
        [3, 4],
        [3, 5],
      ]
    : [
        [4, 4],
        [3, 3],
        [3, 4],
        [2, 4],
      ];
  const must = kind ? [...special, [2, 4]] : [...special, [1, 2], [1, 3], [1, 4], [0, 3]];
  const at = (r: number, c: number) => rows[r][c] !== '.';
  const list = must.filter(([r, c]) => at(r, c));
  const buried = rows.some(
    (row, r) =>
      r >= kind + 2 &&
      [...row].some(
        (_, x) =>
          !at(r, x) &&
          !special.some(([i, j]) => i === r && j === x) &&
          rows.slice(0, r).some((l) => l[x] !== '.'),
      ),
  );
  const cells = rows
    .slice(kind + 2)
    .join('')
    .replaceAll('.', '').length;
  const missing = 10 * (3 - kind) - 4 - cells;
  const roof = kind ? at(2, 3) : at(0, 4);
  const quality = 3 * Number(at(4, 3) && Boolean(kind || at(2, 3))) + 4 * Number(roof) - missing;
  const no = list.length > 0 || buried || missing < 0;
  const grid = rows.map((line, r) => {
    const layer = [...line].map((v, x) =>
      list.some(([i, j]) => i === r && j === x)
        ? '!'
        : special.some(([i, j]) => i === r && j === x)
          ? 'T'
          : v,
    );
    return (side ? layer.reverse() : layer).join('');
  });
  return (
    <Lab
      title="Find the four cells"
      reset={() => start()}
      result={
        list.length
          ? 'Blocked. Remove the red block to leave this T its entry.'
          : buried
            ? 'This edit leaves a hole outside the T. Try taking the cover away.'
            : (roof ? 'Roof present. ' : 'The roof is still missing. ') +
              missing +
              ' cells to fill for the rows. ' +
              quality +
              ' quality points. A full spin still needs a legal route.'
      }
    >
      <div className="lab-actions">
        <Choices
          label="Target"
          options={['Triple', 'Double']}
          current={kind}
          select={(k) => start(k, side)}
        />
        <button type="button" className="btn small" aria-pressed={!!side} onClick={() => flip(1 - side)}>
          Mirror
        </button>
      </div>
      <div className="lab-pair">
        <Matrix
          name="Edit the stack under the blue T"
          size={25}
          rows={grid}
          press={(r, c) => {
            const x = side ? 9 - c : c;
            const next = rows.slice();
            const color = (r === 0 && x === 4 && !kind) || (r === 2 && x === 3 && kind) ? 'Z' : '#';
            next[r] = rows[r].slice(0, x) + (at(r, x) ? '.' : color) + rows[r].slice(x + 1);
            save(next);
          }}
        />
        <div className="lab-options">
          <div className="ar-receipt">
            <span>Centre</span>
            <b>Column {side ? 5 : 4}</b>
          </div>
          <div className="ar-receipt">
            <span>Filled</span>
            <b>
              {cells} of {10 * (3 - kind) - 4}
            </b>
          </div>
          <div className="ar-receipt">
            <span>Quality</span>
            <b>{no ? 'Rejected' : quality}</b>
          </div>
          <span className="lab-count">Blue reserves the T. Tap a cell to change the stack under it.</span>
        </div>
      </div>
    </Lab>
  );
}

// Coordinates from Master, seed 4, turns 17–22. y is height above the floor.
const approach = [
  [
    'Start',
    '',
    'S',
    'Look for three cells in column 6. Twelve other cells are missing from the target rows.',
  ],
  ['Swap, drop', 'S', 'Z', 'The S comes out of hold. Eight cells still missing.'],
  ['Half turn, left twice', 'T', 'Z', 'The first T helps fill the top two rows. Four more cells to go.'],
  ['Half turn, right four', 'L', 'Z', 'Three rows now fit the T. The entry roof is still missing.'],
  ['Swap, right three', 'Z', 'J', 'The Z forms an overhang above the shaft. The next spawn is I.'],
  ['Swap, left three', 'J', 'I', 'Store the I and use J on the left. The second T is finally next.'],
  [
    'Down fifteen',
    'T',
    'I',
    'Drop the T just beside the ledge. The shaft is still too narrow for this pose.',
  ],
  ['Right', 'T', 'I', 'Slide one column under the roof. Now turn counterclockwise.'],
  [
    'Turn left',
    'T',
    'I',
    'The kick moves the origin one column right and two rows down. The T now occupies the last four cells.',
  ],
  [
    'Lock',
    'T',
    'I',
    'The three rows leave together. Check the cells directly under the roof after the clear.',
  ],
];
const pathBlocks: number[][][] = [
  [],
  [
    [4, 2],
    [5, 2],
    [3, 1],
    [4, 1],
  ],
  [
    [1, 2],
    [2, 2],
    [3, 2],
    [2, 1],
  ],
  [
    [7, 2],
    [8, 2],
    [9, 2],
    [7, 1],
  ],
  [
    [6, 4],
    [7, 4],
    [7, 3],
    [8, 3],
  ],
  [
    [0, 4],
    [0, 3],
    [1, 3],
    [2, 3],
  ],
  [
    [4, 4],
    [3, 3],
    [4, 3],
    [5, 3],
  ],
  [
    [5, 4],
    [4, 3],
    [5, 3],
    [6, 3],
  ],
  [
    [6, 2],
    [5, 1],
    [6, 1],
    [6, 0],
  ],
  [],
];
export function TripleTrace() {
  const [n, seek] = useState(0);
  const grid = ['######.###', '##......##', '#.........', blanks, blanks, blanks].map((l) => [...l]);
  const lit: string[] = [];
  for (let i = 1; i <= n; i++) {
    if (i > 5 && i !== n) continue;
    for (const [x, y] of pathBlocks[i]) {
      grid[y][x] = approach[i][1];
      if (n === i) lit.push(5 - y + ',' + x);
    }
  }
  if (n === 9) {
    grid.splice(0, 3);
    for (let k = 0; k < 3; k++) grid.push([...blanks]);
  }
  const stack = grid.reverse().map((r) => r.join(''));
  return (
    <Lab title="Master · Seed 4" reset={() => seek(0)} result={approach[n][3]}>
      <div className="lab-pair">
        <Matrix rows={stack} size={29} marked={lit} name={'Bottom six rows after ' + approach[n][0]} />
        <div className="lab-options">
          <div className="lab-actions">
            <Mascot face="master" size={66} mood={n >= 8 ? 'bliss' : n > 4 ? 'smug' : 'focus'} />
            <strong>{n > 5 ? 'Turn 22' : n ? 'Turn ' + (n + 16) : 'After turn 16'}</strong>
          </div>
          <div className="ar-receipt">
            <span>Hold</span>
            <b>{approach[n][2]}</b>
          </div>
          <div className="ar-receipt">
            <span>Played</span>
            <b>{approach[n][1] || '–'}</b>
          </div>
          <b>{approach[n][0]}</b>
        </div>
      </div>
      <Range label="Replay" value={n} max={9} onChange={seek} />
      <Steps at={n} max={9} seek={seek} label={n === 7 ? 'Kick' : n === 8 ? 'Lock' : 'Next'} />
    </Lab>
  );
}

export function CommitPlan() {
  const [incoming, send] = useState(3),
    [room, open] = useState(12);
  const [zone, bank] = useState(false),
    [style, select] = useState(0);
  const stop = room < 7 || (!zone && incoming + 6 >= room);
  const result =
    room < 7
      ? 'Fewer than seven empty rows. Keep the original decision, even inside the Zone.'
      : stop
        ? 'Garbage would use up the six-row cushion. Skip the longer search.'
        : (zone ? 'Garbage is banked for now. ' : 'Enough room. ') +
          (style
            ? 'Speed tries a double with just three setup moves.'
            : 'Master may spend five turns building a triple.');
  const height = 20 - room;
  const rows = Array.from({ length: 20 }, (_, r) =>
    r < room
      ? r >= room - incoming && !zone
        ? 'ZZZZZZZZZZ'
        : blanks
      : r === room
        ? '##........'
        : r === room + 1
          ? '####...###'
          : '######.###',
  );
  return (
    <Lab
      title="The cost of five more moves"
      result={result}
      reset={() => {
        send(3);
        open(12);
        bank(false);
        select(0);
      }}
    >
      <div className="lab-pair">
        <div className="battle-queue">
          <Matrix size={10} rows={rows} name={'Stack of ' + height + ' rows, ' + incoming + ' incoming'} />
          <span className="lab-count">Purple shows the space at risk.</span>
        </div>
        <div className="lab-options">
          <Choices options={['Master', 'Speed']} current={style} select={select} />
          <Range label="Room" value={room} onChange={open} min={1} max={17} />
          <Range label="Incoming" value={incoming} onChange={send} max={16} />
          <label>
            <input type="checkbox" checked={zone} onChange={() => bank(!zone)} /> Zone active
          </label>
          <div className="lab-actions">
            <Mascot face={style ? 'speed' : 'master'} size={68} mood={stop ? 'stun' : 'smug'} />
            <b>{stop ? 'Keep move' : 'Try setup'}</b>
          </div>
        </div>
      </div>
    </Lab>
  );
}

// Keep the full set of reference landings off other lesson pages.
const RematchPlayer = lazy(() => import('./RematchPlayer'));

export function RematchResults() {
  const [visit, setVisit] = useState(0);
  const [report, update] = useState('Opening the recorded moves…');
  return (
    <Lab title="Twenty-four rematches" reset={() => setVisit((n) => n + 1)} result={report}>
      <Feature name="paired replays">
        <RematchPlayer key={visit} report={update} />
      </Feature>
    </Lab>
  );
}
