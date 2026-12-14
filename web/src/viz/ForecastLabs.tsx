import { useState } from 'react';
import { Lab, Matrix } from './Lab';
import { Chip, Choices, Range } from './LabWidgets';
import { Mascot } from '../components/Mascot';

const maskLine = (n: number, letter: string) =>
  Array.from({ length: 10 }, (_, x) => (n & (1 << x) ? letter : '.')).join('');

export function Footprints() {
  const [well, place] = useState(63),
    [x, slide] = useState(4);
  const bar = 15 << x,
    overlap = well & bar,
    merged = well | bar;
  return (
    <Lab
      title="Do the bits fit?"
      reset={() => {
        place(63);
        slide(4);
      }}
      result={
        overlap
          ? 'Overlap at ' +
            maskLine(overlap, 'I')
              .split('')
              .flatMap((v, i) => (v === 'I' ? [i] : []))
              .join(', ') +
            '. The bar stops a row higher.'
          : merged === 1023
            ? 'All ten bits are set with no collision. Remove this row.'
            : 'The bar fits, leaving gaps in the row.'
      }
    >
      <div className="bit-lab">
        {['Stack', 'Bar', 'AND', 'OR'].map((label, i) => {
          const mask = [well, bar, overlap, merged][i];
          return (
            <div key={label}>
              <span>{label}</span>
              <Matrix
                rows={[maskLine(mask, ['J', 'I', '!', 'S'][i])]}
                name={label}
                size={25}
                press={!i ? (_, c) => place(well ^ (1 << c)) : undefined}
              />
              <b>{mask}</b>
            </div>
          );
        })}
      </div>
      <Range label="Left edge" value={x} max={6} onChange={slide} />
      <span className="lab-count">Click stack cells to toggle them. Slide the I over the same row.</span>
    </Lab>
  );
}

type Turn = { index: number; hold: string; placed: string };
const preview = [...'TJOSLI'];
export function FutureTurns() {
  const [moves, save] = useState<Turn[]>([]);
  const latest = moves.at(-1);
  const index = latest?.index ?? 0,
    hold = latest?.hold ?? '';
  const current = preview[index],
    other = hold || preview[index + 1];
  function spend(swap: boolean) {
    if (!current || (swap && !other)) return;
    save([
      ...moves,
      {
        index: index + 1 + Number(swap && !hold),
        placed: swap ? other : current,
        hold: swap ? current : hold,
      },
    ]);
  }
  return (
    <Lab
      title="The queue never moves"
      reset={() => save([])}
      result={
        !current
          ? 'No known spawn. Stop here even if hold has a piece.'
          : !latest
            ? 'Read T at index 0. An empty hold would let you play J.'
            : 'Played ' +
              latest.placed +
              '. Index ' +
              index +
              ' now points to ' +
              current +
              '. ' +
              (hold ? 'An exchange will advance one.' : 'An empty hold would consume two letters.')
      }
    >
      <div className="queue-index">
        {preview.map((p, i) => (
          <div key={p} className={index === i ? 'now' : ''}>
            <b>{i}</b>
            <Chip piece={p} dim={i < index} />
            <span>{p}</span>
          </div>
        ))}
      </div>
      <div className="lab-actions">
        <button className="btn small primary" onClick={() => spend(false)} disabled={!current}>
          Play {current}
        </button>
        <button className="btn small" onClick={() => spend(true)} disabled={!current || !other}>
          Swap{current && other ? ' for ' + other : ''}
        </button>
        <button className="btn small" disabled={!moves.length} onClick={() => save(moves.slice(0, -1))}>
          Undo
        </button>
      </div>
      <div className="split-strip">
        <div>
          <span>Hold</span>
          <b>{hold || 'Empty'}</b>
        </div>
        <div>
          <span>Placed</span>
          <b>{moves.map((m) => m.placed).join(' ') || '–'}</b>
        </div>
        <div>
          <span>Index</span>
          <b>{index}</b>
        </div>
      </div>
    </Lab>
  );
}

export function BoxGrade() {
  const [rows, set] = useState([3, 3, 3, 3]);
  const [hold, exchange] = useState(false);
  const [preset, show] = useState(0);
  function reset(mode = 0) {
    set(
      [
        [3, 3, 3, 3],
        [24, 24, 24, 24],
        [7, 5, 5, 5],
        [0, 0, 0, 0],
      ][mode],
    );
    show(mode);
  }
  const col = Array.from({ length: 10 }, (_, x) => rows.findIndex((n) => n & (1 << x)));
  const filled = col.filter((n) => n !== -1).length;
  const solid = rows.reduce((n, r) => n & r, 1023);
  const changes = col.slice(1).filter((n, i) => (n === -1) !== (col[i] === -1)).length;
  let edge = 0;
  for (let i = 0; i < 10 && solid & (1 << i); i++) edge++;
  for (let i = 9; i >= 0 && solid & (1 << i); i--) edge++;
  const cells = rows.map((n, r) =>
    [...maskLine(n, 'J')].map((v, x) => (v === '.' && col[x] !== -1 && r > col[x] ? '!' : v)).join(''),
  );
  const holes = cells.join('').split('!').length - 1;
  const strength = maskLine(solid, 'I').split('I').length - 1;
  const points = 6 * edge + 2 * strength - 2 * filled - 22 * holes - changes + 3 * Number(hold);
  return (
    <Lab
      title="Test a wall before betting on it"
      reset={() => {
        reset();
        exchange(false);
      }}
      result={
        points +
        ' shape points. ' +
        holes +
        ' holes cost ' +
        22 * holes +
        '. ' +
        (edge ? 'The edge bonus is ' + 6 * edge + '.' : 'Try growing a solid column at a wall.')
      }
    >
      <Choices options={['Corner', 'Island', 'Cover', 'Empty']} current={preset} select={reset} />
      <div className="lab-pair">
        <div className="battle-queue">
          <Matrix
            size={24}
            name="Paint a four-row target"
            rows={cells}
            press={(r, x) => {
              const n = rows[r] ^ (1 << x);
              if (n === 1023) return;
              set(rows.map((v, i) => (i === r ? n : v)));
              show(-1);
            }}
          />
          <span className="lab-count">Tap to edit · × marks a hole</span>
        </div>
        <div className="lab-options">
          {['Solid at edge', 'Solid', 'Occupied', 'Changes'].map((label, i) => (
            <div className="ar-receipt" key={label}>
              <span>{label}</span>
              <b>{[edge, strength, filled, changes][i]}</b>
            </div>
          ))}
          <label>
            <input type="checkbox" checked={hold} onChange={() => exchange(!hold)} /> Hold an I
          </label>
        </div>
      </div>
    </Lab>
  );
}

export function BoxSearch() {
  const [middle, order] = useState(0),
    [budget, allow] = useState(1);
  const options = middle ? [7, 6, 8] : [6, 7, 8];
  const used = Math.min(middle ? 2 : 1, budget),
    solved = budget > middle;
  return (
    <Lab
      title="Two O pieces. One question left."
      reset={() => {
        order(0);
        allow(1);
      }}
      result={
        !budget
          ? 'The root moves are known, but no later position has been expanded.'
          : solved
            ? 'Proved in ' +
              used +
              ' expansion' +
              (used === 1 ? '' : 's') +
              '. The final O fills the last two columns and both rows disappear.'
            : 'The middle leaves two single gaps. We used our only question. Changing the order can change what we can prove.'
      }
    >
      <div className="lab-pair">
        <div className="battle-queue">
          <Matrix rows={['JJJJJJ....', 'JJJJJJ....']} size={18} name="Four gaps in each row" />
          <Chip piece="O" />
        </div>
        <div className="lab-options">
          <Choices options={['Edge first', 'Middle first']} current={middle} select={order} />
          <Range label="Budget" value={budget} max={3} onChange={allow} />
        </div>
      </div>
      <div className="proof-tree">
        {options.map((x, i) => {
          const row = 'JJJJJJ' + '.'.repeat(x - 6) + 'OO' + '.'.repeat(8 - x);
          return (
            <div key={x} className={i < used ? 'tested' : ''}>
              <span>Column {x}</span>
              <Matrix rows={[row, row]} size={12} name={'Square at ' + x} />
              <b>{i >= used ? 'Unvisited' : x === 7 ? 'Blocked' : 'Empty next'}</b>
            </div>
          );
        })}
      </div>
      <div className="lab-actions">
        <Mascot face="perfect" size={54} mood={solved ? 'bliss' : 'stun'} />
        <span>
          Used {used} of {budget}
        </span>
      </div>
    </Lab>
  );
}
