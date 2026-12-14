import { useState } from 'react';
import { Lab, Matrix } from './Lab';
import { Range, Choices, Steps } from './LabWidgets';

const lines = [35, 36, 36, 38, 41, 41, 43];
const at = [104, 107, 110, 114, 119, 121, 124];
const t = (seconds: number) => Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');

export function Races() {
  const [i, seek] = useState(2);
  const [target, set] = useState(40);
  const done = lines[i] >= target,
    buzzer = at[i] >= 120;
  const finish = lines.findIndex((v) => v >= target);
  const sprint = done ? lines[finish] : lines[i];
  return (
    <Lab
      title="A finish line and a buzzer"
      reset={() => {
        seek(0);
        set(40);
      }}
      result={
        done && buzzer
          ? 'Sprint stopped at ' +
            sprint +
            ' lines. Blitz accepted 41 before the clock ran out. Marathon is still running.'
          : done
            ? 'Sprint is home. Blitz still has ' + (120 - at[i]) + ' seconds.'
            : buzzer
              ? 'Blitz has finished. Sprint needs ' + (target - lines[i]) + ' more.'
              : 'At ' +
                t(at[i]) +
                ', Sprint needs ' +
                (target - lines[i]) +
                ' more lines. Blitz has ' +
                (120 - at[i]) +
                ' seconds.'
      }
    >
      <div className="race-bars">
        <Meter name="Sprint" n={sprint} goal={target} text={sprint + ' / ' + target} />
        <Meter name="Blitz" n={at[i]} goal={120} text={t(Math.max(0, 120 - at[i]))} tint="#f09b55" />
        <Meter name="Marathon" n={lines[i]} goal={150} text={lines[i] + ' / 150'} tint="#9179e5" />
      </div>
      <Range label="Sprint target" min={38} max={43} value={target} onChange={set} />
      <div className="lab-count">
        Recorded run · {t(at[i])} · {lines[i]} lines
      </div>
      <Steps at={i} max={6} seek={seek} label="Next lock" />
    </Lab>
  );
}

export function Meter({
  name,
  n,
  goal,
  text,
  tint = 'var(--forge)',
}: {
  name: string;
  n: number;
  goal: number;
  text: string;
  tint?: string;
}) {
  return (
    <div>
      <span>{name}</span>
      <div className="race-track">
        <i style={{ width: Math.min(100, (100 * n) / goal) + '%', background: tint }} />
      </div>
      <b>{text}</b>
    </div>
  );
}

const clears = [2, 1, 4, 0, 3, 1, 3, 2];
const seconds = [0, 5, 9, 15, 16, 23, 24, 31, 38];
export function Splits() {
  const [at, seek] = useState(3);
  const [stride, sel] = useState(1);
  const every = [2, 4, 8][stride];
  const kind = clears.slice(0, at);
  let total = 0;
  const tape: { x: number; ms: number; other: number }[] = [];
  for (const [i, n] of kind.entries()) {
    for (let x = total + 1; x <= total + n; x++) {
      if (x % every === 0) tape.push({ x, ms: seconds[i + 1], other: x * 2.25 });
    }
    total += n;
  }
  const last = tape.at(-1);
  const diff = last ? last.ms - last.other : 0;
  const result = !last
    ? 'No common checkpoint yet. You need ' + (every - total) + ' more lines.'
    : 'Compare at ' +
      last.x +
      ' lines. You took ' +
      last.ms +
      's, the ghost took ' +
      last.other +
      's. ' +
      (diff === 0 ? 'Dead even.' : Math.abs(diff) + 's ' + (diff > 0 ? 'behind.' : 'ahead.'));
  return (
    <Lab
      title="Same distance first"
      reset={() => {
        seek(0);
        sel(1);
      }}
      result={result}
    >
      <Choices options={['Every 2', 'Every 4', 'Every 8']} current={stride} select={sel} />
      <div className="race-bars">
        <Meter name="You" n={total} goal={16} text={total + ' lines'} />
        <Meter
          name="Ghost"
          n={Math.floor(seconds[at] / 2.25)}
          goal={16}
          text={Math.min(16, Math.floor(seconds[at] / 2.25)) + ' lines'}
          tint="#9179e5"
        />
      </div>
      <div className="split-strip">
        {Array.from({ length: 16 / every }, (_, i) => {
          const val = tape[i];
          return (
            <div key={i} className={val ? 'passed' : ''}>
              <b>{(i + 1) * every}</b>
              <span>{val ? val.ms + 's' : '—'}</span>
            </div>
          );
        })}
      </div>
      <div className="lab-count">
        {seconds[at]}s played · {at ? 'last lock +' + clears[at - 1] : 'at the start'} · ghost runs at 2.25s
        per line
      </div>
      <Steps
        at={at}
        max={clears.length}
        seek={seek}
        label={at < clears.length ? 'Clear ' + clears[at] : 'End'}
      />
    </Lab>
  );
}

const initial = ['..........', '..I.......', '..I.......', '..I...OO..', '..IJJJOO..', '...JLL....'];
export function Floor() {
  const [grid, set] = useState(initial);
  const [last, skip] = useState(3);
  const [ticket, choose] = useState(3);
  const [lost, eject] = useState<string | null>(null);
  const [overflow, lose] = useState(false);
  const col = ticket < last ? ticket : ticket + 1;
  const row = '##########'
    .split('')
    .map((c, i) => (i === col ? '.' : c))
    .join('');
  function lift() {
    set([...grid.slice(1), row]);
    eject(grid[0]);
    skip(col);
    if (grid[0] !== initial[0]) lose(true);
  }
  return (
    <Lab
      title="Follow the ejected row"
      reset={() => {
        set(initial);
        skip(3);
        choose(3);
        lose(false);
        eject(null);
      }}
      result={
        (lost ? 'Removed ' + lost.replaceAll('.', '').length + ' blocks. ' : '') +
        (overflow ? 'Overflow stays true.' : 'No overflow yet.') +
        ' Ticket ' +
        ticket +
        ' skips column ' +
        last +
        ' and lands in column ' +
        col +
        '.'
      }
    >
      <div className="lab-pair">
        <div className="floor-board">
          <span className="lab-count">Out of play</span>
          <Matrix name="Last ejected row" rows={[lost ?? initial[0]]} size={22} />
          <Matrix name="Six rows in play" rows={grid} size={22} />
          <Matrix name="Incoming row" rows={[row]} marked={['0,' + col]} size={22} />
          <span className="lab-count">Next row</span>
        </div>
        <div className="lab-options">
          <Range label="Ticket" max={8} value={ticket} onChange={choose} />
          <div className="ar-receipt">
            <span>Skip</span>
            <b>{last}</b>
          </div>
          <div className="ar-receipt">
            <span>New gap</span>
            <b>{col}</b>
          </div>
          <div className="ar-receipt">
            <span>Overflow</span>
            <b>{String(overflow)}</b>
          </div>
          <button className="btn primary small" onClick={lift}>
            Raise one
          </button>
        </div>
      </div>
    </Lab>
  );
}

type Lock = { grey: number; rows: number; ms: number };
function pressure(tape: Lock[]) {
  let due = 4000,
    waiting = 0,
    sent = 0,
    dug = 0,
    supplied = 6,
    rise = 0,
    fill = 0;
  for (const action of tape) {
    const before = dug;
    dug = Math.min(20, dug + action.grey);
    fill = Math.min(dug - before, 20 - supplied);
    supplied += fill;
    while (due <= action.ms) {
      waiting++;
      due += Math.max(1000, 4000 - 250 * Math.floor(due / 10000));
    }
    rise = action.rows > 0 ? 0 : Math.min(4, waiting);
    sent += rise;
    waiting -= rise;
  }
  return { due, waiting, sent, dug, supplied, rise, fill };
}
export function Tide() {
  const [tape, act] = useState<Lock[]>([]);
  const [seconds, wait] = useState(5);
  const { due, waiting, sent, dug, supplied, rise, fill } = pressure(tape);
  const ms = tape.at(-1)?.ms ?? 0;
  const add = (rows: number, grey: number) => act([...tape, { ms: ms + seconds * 1000, grey, rows }]);
  return (
    <Lab
      title="Two reasons to raise a row"
      reset={() => {
        act([]);
        wait(5);
      }}
      result={
        !tape.length
          ? 'No locks yet. First deadline at 4s. Try a dig, then a clear, then a miss.'
          : 'At ' +
            ms / 1000 +
            's, Dig replaced ' +
            fill +
            '. Survival raised ' +
            rise +
            ' and still owes ' +
            waiting +
            '. Next deadline at ' +
            due / 1000 +
            's.'
      }
    >
      <div className="lab-pair">
        <div className="lab-options">
          <strong>Dig</strong>
          <div className="ar-receipt">
            <span>Removed</span>
            <b>{dug} / 20</b>
          </div>
          <div className="ar-receipt">
            <span>In the well</span>
            <b>{supplied - dug}</b>
          </div>
          <div className="ar-receipt">
            <span>Still to supply</span>
            <b>{20 - supplied}</b>
          </div>
        </div>
        <div className="lab-options">
          <strong>Survival</strong>
          <div className="ar-receipt">
            <span>Collected</span>
            <b>{sent + waiting}</b>
          </div>
          <div className="ar-receipt">
            <span>Raised</span>
            <b>{sent}</b>
          </div>
          <div className="ar-receipt">
            <span>Waiting</span>
            <b>{waiting}</b>
          </div>
        </div>
      </div>
      <Range label="Next lock in" min={1} max={20} value={seconds} onChange={wait} unit="s" />
      <div className="lab-actions">
        <button className="btn small" onClick={() => act(tape.slice(0, -1))} disabled={!tape.length}>
          Undo
        </button>
        <button
          className="btn small"
          onClick={() => add(2, Math.min(2, supplied - dug))}
          disabled={dug === 20}
        >
          Dig two
        </button>
        <button className="btn small" onClick={() => add(1, 0)}>
          Plain clear
        </button>
        <button className="btn small" onClick={() => add(0, 0)}>
          Miss
        </button>
      </div>
      <span className="lab-count">These counters ignore top-out so you can study the schedule.</span>
    </Lab>
  );
}
