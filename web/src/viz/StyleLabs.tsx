import { useState } from 'react';
import { Lab, Matrix } from './Lab';
import { Range, Choices, Steps } from './LabWidgets';
import { Mascot } from '../components/Mascot';

const empty = '..........';
const fullWall = '######....';
const repeat = (s: string, n: number) => Array<string>(n).fill(s);
const sequence: [string, number[]][] = [
  ['I', [169, 179, 189, 199]],
  ['J', [186, 187, 188, 198]],
  ['L', [176, 186, 196, 197]],
  ['T', [187, 188, 189, 198]],
  ['S', [176, 186, 187, 197]],
  ['Z', [187, 188, 198, 199]],
];
export function Residue() {
  const [i, seek] = useState(2);
  const rows = [empty, empty, ...repeat(fullWall, 5), '#########.'];
  let marked: string[] = [];
  for (let action = 0; action < i; action++) {
    if (action % 2 === 0) {
      const [letter, ids] = sequence[action / 2];
      rows.forEach((line, r) => {
        rows[r] = [...line].map((v, x) => (ids.includes((r + 12) * 10 + x) ? letter : v)).join('');
      });
      marked = ids.map((id) => Math.floor(id / 10) - 12 + ',' + (id % 10));
    } else {
      rows.pop();
      rows.unshift(empty);
      marked = [];
    }
  }
  const residue = rows.reduce((n, r) => n + r.slice(6).replaceAll('.', '').length, 0);
  const combo = Math.floor(i / 2);
  return (
    <Lab
      title="How long can three cells last?"
      reset={() => seek(0)}
      result={
        i === 12
          ? 'Six consecutive singles. Three cells still occupy the lane. The wall has run out.'
          : i % 2 === 0
            ? 'A ' +
              sequence[combo][0] +
              ' is next. Find the four places it could occupy to fill the last row.'
            : 'Seven blocks are in the four columns. The bottom row will take four of them.'
      }
    >
      <div className="lab-pair">
        <div className="ar-mini four-columns">
          <Matrix
            name="Six rows of a combo with the right four columns marked"
            rows={rows}
            marked={marked}
            size={26}
          />
        </div>
        <div className="lab-options">
          <div className="ar-receipt">
            <span>Remaining wall</span>
            <b>{6 - combo}</b>
          </div>
          <div className="ar-receipt">
            <span>In lane</span>
            <b>{residue}</b>
          </div>
          <div className="ar-receipt">
            <span>Clears</span>
            <b>{combo}</b>
          </div>
        </div>
      </div>
      <Steps
        at={i}
        max={12}
        seek={seek}
        label={i === 12 ? 'Done' : i % 2 ? 'Remove row' : 'Play ' + sequence[combo][0]}
      />
    </Lab>
  );
}

export function Spend() {
  const initial = { ready: 11, combo: 0 };
  const [{ ready, combo }, play] = useState(initial),
    [target, set] = useState(12),
    [incoming, send] = useState(0);
  const threat = ready + incoming >= 16;
  const spend = threat || ready >= target || combo > 0;
  const reset = () => {
    play(initial);
    set(12);
    send(0);
  };
  const choice = ready === 0 ? 'Rebuild' : threat ? 'Escape' : spend ? 'Combo' : 'Build';
  return (
    <Lab
      title="One more row?"
      reset={reset}
      result={
        choice +
        '. ' +
        (ready === 0
          ? 'No wall remains. Start again.'
          : threat
            ? 'A rise would bring the peak to ' + (ready + incoming) + '.'
            : combo
              ? 'An active streak is worth continuing.'
              : spend
                ? 'The wall has reached the target.'
                : 'There is room below the target and enough clearance.')
      }
    >
      <div className="lab-pair">
        <div className="ar-mini">
          <Matrix
            name="Simplified height diagram. Red is incoming pressure."
            size={13}
            rows={[
              ...repeat(empty, Math.max(0, 20 - incoming - ready)),
              ...repeat(fullWall, ready),
              ...repeat('SSSSSSSSS.', incoming),
            ].slice(-20)}
          />
        </div>
        <div className="lab-options">
          <Mascot face="wide" size={78} mood={threat ? 'stun' : combo ? 'hype' : 'focus'} />
          <div className="ar-receipt">
            <span>Ready</span>
            <b>{ready}</b>
          </div>
          <div className="ar-receipt">
            <span>Combo</span>
            <b>{combo}</b>
          </div>
          <Range label="Target" min={6} max={14} value={target} onChange={set} />
          <Range label="Incoming" max={7} value={incoming} onChange={send} />
          <div className="lab-actions">
            <button
              className="btn small"
              disabled={ready === 16}
              onClick={() => play({ ready: ready + 1, combo: 0 })}
            >
              Build one
            </button>
            <button
              className="btn small"
              disabled={ready === 0}
              onClick={() => play({ ready: ready - 1, combo: combo + 1 })}
            >
              Clear one
            </button>
          </div>
        </div>
      </div>
      <span className="lab-count">Each step changes one complete wall row. Incoming is a preview.</span>
    </Lab>
  );
}

export function Speed() {
  const [move, pick] = useState(0),
    [roof, build] = useState(true);
  const rows = [
    empty,
    empty,
    roof ? '.....#....' : empty,
    '#####...##',
    '######.###',
    '######.###',
    '######.###',
    '######.###',
  ];
  // The long piece goes to the floor. The T approaches on its side.
  const pose = move === 0 ? [46, 56, 66, 76] : move === 1 ? [26, 36, 37, 46] : [35, 36, 37, 46];
  const board = rows.map((line, y) =>
    [...line].map((c, x) => (pose.includes(y * 10 + x) ? (move ? 'T' : 'I') : c)).join(''),
  );
  const won = board.filter((row) => !row.includes('.')).length;
  return (
    <Lab
      title="Two uses for column 6"
      reset={() => {
        pick(0);
        build(true);
      }}
      result={
        move === 0
          ? 'The I fills the lowest four gaps. Look at the two empty shoulders above them.'
          : move === 1
            ? 'The upright T can still turn. Where will the left arm land?'
            : roof
              ? 'A full T double. The roof prevents an upward slide. Three shaft rows remain underneath.'
              : 'Still a double. Without the roof this in-place turn can slide up. No full spin.'
      }
    >
      <div className="lab-pair">
        <Matrix name="Six on the left, one central shaft and three on the right" rows={board} size={27} />
        <div className="lab-options">
          <div className="ar-receipt">
            <span>Filled rows</span>
            <b>{won}</b>
          </div>
          <Choices options={['I down', 'T on edge', 'T turned']} current={move} select={pick} />
          <label>
            <input type="checkbox" checked={roof} onChange={(e) => build(e.target.checked)} /> Overhang at
            column 5
          </label>
        </div>
      </div>
    </Lab>
  );
}

export function Dig() {
  const first = ['....L.....', '....L.....', '..T.......', '####.#####', '##.#######', '###.######'];
  const [grid, set] = useState(first);
  const reset = () => set(first);
  const column = grid.findIndex((r) => r.includes('#'));
  const x = column < 0 ? -1 : grid[column].indexOf('.');
  const dirty = grid.filter((r) => r.includes('#')).length;
  const cover = grid.slice(0, column).filter((r) => r[x] !== '.').length;
  function open() {
    if (column < 0) return;
    const next = grid.slice();
    if (cover > 0) {
      const y = grid.findIndex((r) => r[x] !== '.');
      next[y] = grid[y].slice(0, x) + '.' + grid[y].slice(x + 1);
    } else {
      next.splice(column, 1);
      next.unshift(empty);
    }
    set(next);
  }
  return (
    <Lab
      title="Trace the next garbage gap"
      reset={reset}
      result={
        !dirty
          ? 'No garbage remains. There is no target.'
          : cover
            ? 'Column ' +
              x +
              ' has ' +
              cover +
              (cover === 1 ? ' block' : ' blocks') +
              ' above the gap. A straight drop cannot reach it yet.'
            : 'Column ' + x + ' is open. Predict the new target before taking out the row.'
      }
    >
      <div className="lab-pair">
        <Matrix
          rows={grid}
          name="Grey garbage rows with the route to the first gap outlined"
          size={26}
          marked={Array.from({ length: column + 1 }, (_, r) => r + ',' + x)}
        />
        <div className="lab-options">
          <div className="ar-receipt">
            <span>Garbage rows</span>
            <b>{dirty}</b>
          </div>
          <div className="ar-receipt">
            <span>Target column</span>
            <b>{x < 0 ? '—' : x}</b>
          </div>
          <div className="ar-receipt">
            <span>Cover</span>
            <b>{dirty ? cover : 0}</b>
          </div>
          <button className="btn small" onClick={open} disabled={!dirty}>
            {!dirty ? 'Done' : cover ? 'Lift a blocker' : 'Remove row'}
          </button>
        </div>
      </div>
      <span className="lab-count">This diagram lets you remove individual blocks to inspect the scan.</span>
    </Lab>
  );
}
