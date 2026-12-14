import { stats, finalists as branches } from './replyModel';
import { useState } from 'react';
import { Lab, Matrix } from './Lab';
import { Chip, Choices, Range, Steps } from './LabWidgets';

const initial = ['.....', '.#...', '.#.##', '##.#.', '##.##'];
export function Profile() {
  const [rows, set] = useState(initial),
    [show, toggle] = useState(false);
  const { height, holes, bumps, marks, heights } = stats(rows);
  function flip(r: number, c: number) {
    const next = rows.slice();
    next[r] = [...rows[r]].map((ch, i) => (c === i ? (ch === '.' ? '#' : '.') : ch)).join('');
    set(next);
  }
  return (
    <Lab
      title="Can a flat board hide holes?"
      result={
        show
          ? `Height ${height}. Holes ${holes}. Bumpiness ${bumps}. ${bumps === 0 && holes > 0 ? 'Flat on top, still full of gaps.' : 'Try making the roof level without filling anything underneath it.'}`
          : 'Predict the three numbers, then reveal. Each outlined cell below a roof counts toward holes.'
      }
      reset={() => {
        set(initial);
        toggle(false);
      }}
    >
      <div className="lab-pair">
        <Matrix rows={rows} name="Editable five-column well" press={flip} marked={show ? marks : []} />
        <div className="lab-options">
          <span>Press any cell to toggle it.</span>
          <code>heights = [{show ? heights.join(', ') : '…'}]</code>
          <button className="btn primary small" onClick={() => toggle(!show)}>
            {show ? 'Hide measures' : 'Reveal measures'}
          </button>
          <button className="btn small" onClick={() => set(['#####', ...rows.slice(1)])}>
            Cap the top
          </button>
          <button className="btn small" onClick={() => set(initial.map(() => '.....'))}>
            Empty
          </button>
        </div>
      </div>
    </Lab>
  );
}

export function Scratch() {
  const [at, seek] = useState(0),
    [copy, choose] = useState(0);
  const live = ['......', '#....#', '##..##', '##..##'].map((r) => [...r]);
  // Run the two copying strategies on real nested arrays. Removing the rows from
  // the trial can hide a write that is still visible in the original.
  const trial = copy ? live.map((row) => row.slice()) : live.slice();
  if (at > 0) for (const r of [2, 3]) trial[r][2] = trial[r][3] = 'O';
  if (at === 2) trial.splice(2, 2);
  if (at === 2) trial.unshift([...'......'], [...'......']);
  const shared = live.filter((r) => trial.includes(r)).length;
  const mutated = live[3][2] === 'O';
  return (
    <Lab
      title="Which board owns that row?"
      reset={() => {
        choose(0);
        seek(0);
      }}
      result={`${shared} shared row arrays. ${
        mutated
          ? at === 2
            ? 'The trial removed its full rows, but the live well kept the writes. A correct-looking answer can hide a bug.'
            : 'Both wells received the O. One write reached two names for the same row.'
          : at
            ? 'No change in the live well. You can try a different landing from the same start.'
            : 'Predict which board will change when you lock the O.'
      }`}
    >
      <Choices options={['Copy the list', 'Copy each row too']} current={copy} select={choose} />
      <div className="row-lab">
        {[live, trial].map((g, i) => (
          <div key={i}>
            <strong>{i ? 'Trial' : 'Live'}</strong>
            <Matrix rows={g.map((r) => r.join(''))} name={i ? 'Trial board' : 'Live game'} size={33} />
          </div>
        ))}
      </div>
      <Steps at={at} seek={seek} max={2} label={at === 0 ? 'Lock O' : 'Remove rows'} />
    </Lab>
  );
}

// Turn 18 in a real game, recorded using the starting policy on seed 1.
const options = [
  [
    '..........',
    '..........',
    '.......#..',
    '....#.##LL',
    '###.#####L',
    '#########L',
    '#########.',
    '#########.',
    '#########.',
  ],
  [
    '..........',
    '.......LL.',
    '.......#L.',
    '....#.##L.',
    '###.#####.',
    '#########.',
    '#########.',
    '#########.',
    '#########.',
  ],
].map((before) => {
  const kept = before.filter((row) => row.includes('.'));
  const lines = before.length - kept.length;
  const after = [...Array<string>(lines).fill('..........'), ...kept];
  return { before, after, lines, ...stats(after) };
});
export function Trade() {
  const [lines, pay] = useState(8),
    [cost, penalize] = useState(6),
    [after, resolve] = useState(false);
  const scores = options.map((m) => m.lines * lines - m.height * 0.5 - m.holes * cost - m.bumps * 0.35);
  const d = scores[0] - scores[1];
  return (
    <Lab
      title="One clear or an open well?"
      reset={() => {
        pay(8);
        penalize(6);
        resolve(false);
      }}
      result={`${Math.abs(d) < 0.0001 ? 'A tie. Generation order decides.' : `${d > 0 ? 'A' : 'B'} wins by ${Math.abs(d).toFixed(2)}. `} A seals three holes in the last column. B leaves a tall edge, with room to drop an I.`}
    >
      <Choices
        options={['At contact', 'After clear']}
        current={Number(after)}
        select={(i) => resolve(Boolean(i))}
      />
      <div className="row-lab">
        {options.map((m, i) => (
          <div key={i}>
            <strong>{i ? 'B · Open' : 'A · Clear'}</strong>
            <Matrix
              rows={after ? m.after : m.before}
              name={i ? 'L beside an open well' : 'L covering the well'}
              marked={after ? m.marks : []}
              size={23}
            />
            <span>
              {m.lines} cleared · {m.holes} holes
              <br />
              <b>Value {scores[i].toFixed(2)}</b>
            </span>
          </div>
        ))}
      </div>
      <Range label="Per line" value={lines} onChange={pay} max={18} step={0.1} readout={lines.toFixed(1)} />
      <Range
        label="Per hole"
        value={cost}
        onChange={penalize}
        max={12}
        step={0.1}
        readout={cost.toFixed(1)}
      />
    </Lab>
  );
}

type Pose = { row: number; col: number; path: string[] };
const id = (p: Pose) => p.row + ',' + p.col;
function traceGraph(narrow: boolean, prune: boolean) {
  const board = [
    '..........',
    '..........',
    narrow ? '..........' : '###.......',
    narrow ? '###.......' : '..........',
    '..........',
    '.....#####',
  ];
  const fits = (r: number, c: number) =>
    [r, r + 1].every((y) => board[y]?.[c] === '.' && board[y]?.[c + 1] === '.');
  const first: Pose = { row: 0, col: 3, path: [] };
  const list = [first],
    found = new Set([id(first)]);
  const frames = [];
  for (let head = 0; head < list.length; head++) {
    const p = list[head];
    const hit = p.col === 0 && p.row === 4;
    const next: Pose[] = [];
    const stop = prune && !fits(p.row + 1, p.col);
    if (!hit && !stop) {
      for (const [dy, dx, key] of [
        [1, 0, '↓'],
        [0, -1, '←'],
        [0, 1, '→'],
      ] as const) {
        const n = { row: p.row + dy, col: p.col + dx, path: [...p.path, key] };
        if (!fits(n.row, n.col) || found.has(id(n))) continue;
        next.push(n);
        list.push(n);
        found.add(id(n));
      }
    }
    frames.push({ p, hit, stop, next, queue: list.slice(head + 1), done: list.slice(0, head) });
    if (hit) break;
  }
  return { board, frames };
}
export function Frontier() {
  const [at, seek] = useState(0),
    [prune, cut] = useState(false),
    [narrow, fit] = useState(true);
  const { board, frames } = traceGraph(narrow, prune);
  const { p, hit, stop, queue, next, done } = frames[at];
  const room = board.map((r) => [...r]),
    states = board.map((r) => [...r]);
  for (let r = p.row; r <= p.row + 1; r++) for (let c = p.col; c <= p.col + 1; c++) room[r][c] = 'O';
  for (const pose of done) states[pose.row][pose.col] = 'T';
  for (const pose of queue) states[pose.row][pose.col] = 'L';
  states[p.row][p.col] = 'O';
  const message = hit
    ? 'Found it. Follow these inputs and commit with drop.'
    : !queue.length
      ? 'Out of states. The shortcut discarded the sideways move that leads to the target.'
      : stop
        ? 'Grounded. With the shortcut on, this node adds no neighbours.'
        : next.length
          ? 'Enqueued ' +
            next.map((n) => '(' + id(n) + ')').join(' and ') +
            '. Already seen poses never join twice.'
          : 'All neighbours of this pose are blocked or already visited.';
  return (
    <Lab
      title="Trace a breadth-first search"
      reset={() => {
        seek(0);
        cut(false);
        fit(true);
      }}
      result={`Examining (${id(p)}). ${message} ${queue.length} waiting.`}
    >
      <div className="row-lab">
        <div>
          <strong>Piece</strong>
          <Matrix
            rows={room.map((r) => r.join(''))}
            marked={['4,0', '5,0', '4,1', '5,1']}
            name="Moving square and outlined target"
            size={24}
          />
        </div>
        <div>
          <strong>Top-left cells</strong>
          <Matrix
            rows={states.map((r) => r.join(''))}
            name="Visited in blue, waiting in teal, current in green"
            size={24}
          />
        </div>
      </div>
      <div className="frontier-key">
        <span>Current</span>
        <span>Queued</span>
        <span>Visited</span>
      </div>
      <div className="queue-trace">
        <span>
          Route <b>{p.path.join(' ') || 'Start'}</b>
        </span>
        <span>
          Queue{' '}
          <b>
            {hit
              ? 'Search stopped'
              : queue
                  .slice(0, 5)
                  .map((n) => '(' + id(n) + ')')
                  .join(' ') || 'Empty'}
            {!hit && queue.length > 5 ? ' …' : ''}
          </b>
        </span>
      </div>
      <label>
        <input
          type="checkbox"
          checked={prune}
          onChange={() => {
            cut(!prune);
            seek(0);
          }}
        />
        Stop expanding grounded poses
      </label>
      <label>
        <input
          type="checkbox"
          checked={!narrow}
          onChange={() => {
            fit(!narrow);
            seek(0);
          }}
        />
        Raise the roof one row
      </label>
      <Range label="Queue head" max={frames.length - 1} value={at} onChange={seek} />
      <div className="lab-actions">
        <button className="btn small" disabled={!at} onClick={() => seek(at - 1)}>
          Back
        </button>
        <button className="btn small" disabled={at === frames.length - 1} onClick={() => seek(at + 1)}>
          Pop next
        </button>
        <button className="btn primary small" onClick={() => seek(frames.length - 1)}>
          Run to end
        </button>
      </div>
    </Lab>
  );
}

export function Branch() {
  const [pocket, choose] = useState(0),
    [used, disable] = useState(false),
    [preview, limit] = useState(2);
  const visible = ['O', 'I'].slice(0, preview);
  const letter = pocket ? 'J' : visible[0];
  const queue = visible.slice(pocket ? 0 : 1);
  const allowed = !used && !!letter;
  return (
    <Lab
      title="Build the two visible futures"
      reset={() => {
        choose(0);
        disable(false);
        limit(2);
      }}
      result={
        used
          ? 'Only keep is legal. You already used hold for this piece.'
          : !allowed
            ? 'The pocket and preview are empty. There is no known piece to simulate for a swap.'
            : `Keep preserves the S pose. Hold spawns ${letter} fresh. ${pocket ? 'The preview stays intact.' : 'The first preview is consumed.'} ${queue.length ? '' : 'The reply is unknown.'}`
      }
    >
      <Choices options={['Empty pocket', 'J in pocket']} current={pocket} select={choose} />
      <div className="row-lab">
        {[true, false].map((keep) => {
          const known = keep || allowed;
          const next = keep ? visible : queue;
          return (
            <div key={String(keep)}>
              <strong>{keep ? 'Keep' : 'Hold'}</strong>
              <Chip piece={known ? (keep ? 'S' : letter) : ''} />
              <span>
                {known ? (keep ? 'Original pose' : 'Fresh spawn') : 'Unavailable'}
                <br />
                Pocket <b>{known ? (keep ? (pocket ? 'J' : '∅') : 'S') : '–'}</b>
                <br /> Next <b>{known ? next.join(' ') || '?' : '–'}</b>
              </span>
            </div>
          );
        })}
      </div>
      <Range label="Visible letters" max={2} value={preview} onChange={limit} />
      <label>
        <input type="checkbox" checked={used} onChange={() => disable(!used)} />
        Hold already used
      </label>
    </Lab>
  );
}

// The first six stable finalists from the supplied L + I position. Each has
// exactly seventeen straight replies for I. These numbers are checked fixtures.
const finalists = branches.map(({ name, now, high }) => [name, now.score, high] as const);
export function Beam() {
  const [width, limit] = useState(3),
    [discount, tune] = useState(50);
  const scores = finalists.map(([, now, next], i) =>
    i < Math.max(1, width) ? now + (width ? (next * discount) / 100 : 0) : -Infinity,
  );
  const best = scores.indexOf(Math.max(...scores));
  const n = 17 * width;
  return (
    <Lab
      title="Spend your next 17 evaluations"
      reset={() => {
        limit(3);
        tune(50);
      }}
      result={`${n} reply evaluations. ${finalists[best][0]} wins with ${scores[best].toFixed(3)}. ${
        width === 0
          ? 'No reply work at all.'
          : width === 1
            ? 'One forecast, but no alternative to choose.'
            : best === 0
              ? 'The future is worth too little to change the greedy choice.'
              : 'The I fits well enough to make up the immediate cost.'
      }`}
    >
      <Range label="Width" max={6} value={width} onChange={limit} />
      <Range label="Discount" step={5} max={100} value={discount} unit="%" onChange={tune} />
      <div className="beam-table">
        <div>
          <span>Root</span>
          <span>Now</span>
          <span>Reply</span>
          <span>Total</span>
        </div>
        {finalists.map(([name, now, next], i) => (
          <div key={name} data-wins={i === best} data-skipped={!Number.isFinite(scores[i])}>
            <span>{name}</span>
            <span>{now.toFixed(2)}</span>
            <span>{i < width ? next.toFixed(2) : '—'}</span>
            <span>{Number.isFinite(scores[i]) ? scores[i].toFixed(3) : 'cut'}</span>
          </div>
        ))}
      </div>
    </Lab>
  );
}

// Short tapes taken from seededGame plus takeNext. Exposing the letters here
// helps debug the dealer. A real planning function sees only its own two previews.
const sequences = ['SOIJLTZTJILZSOZLSTIOJ', 'OJLSTIZJIOSTLZJSZLOTI', 'LIJSOZTOTLZJSISJILTZO'];
export function Streams() {
  const [seed, select] = useState(0),
    [a, left] = useState(1),
    [b, right] = useState(1);
  const [bug, link] = useState(false);
  const tape = sequences[seed];
  const pos = [a, bug ? a + b : b];
  return (
    <Lab
      title="Do both players really get the same deal?"
      reset={() => {
        select(0);
        left(1);
        right(1);
        link(false);
      }}
      result={
        bug
          ? 'The right cursor now depends on two players. Advance the left and watch what happens to the right preview. This models one shared dealer.'
          : a === b
            ? 'Same seed and same number of draws. The next letters match.'
            : 'The two players are reading different parts of the same sequence. Advance the trailing cursor until the counts match.'
      }
    >
      <Choices options={['Seed 42', 'Seed 1', 'Seed 32']} current={seed} select={select} />
      {pos.map((cursor, i) => (
        <div key={i} className="seed-lane">
          <span>{i ? 'Right' : 'Left'} · preview</span>
          <div>
            {[...tape.slice(cursor, cursor + 2)].map((letter, j) => (
              <Chip key={j} piece={letter} />
            ))}
          </div>
          <button
            className="btn small"
            disabled={(i ? b : a) >= 9}
            onClick={() => (i ? right(b + 1) : left(a + 1))}
          >
            Draw {i ? 'right' : 'left'}
          </button>
          <div className="seed-tape" aria-label={`Preview at positions ${cursor} and ${cursor + 1}`}>
            {[...tape].map((c, j) => (
              <b key={j} data-active={j === cursor || j === cursor + 1} data-past={j < cursor}>
                {c}
              </b>
            ))}
          </div>
        </div>
      ))}
      <label>
        <input type="checkbox" checked={bug} onChange={() => link(!bug)} />
        Bug experiment · make the right cursor read the sum of both counts
      </label>
    </Lab>
  );
}

export function Verdict() {
  const [which, pick] = useState(0),
    [a, left] = useState(false),
    [b, right] = useState(false);
  const [lead, change] = useState(2),
    [at, seek] = useState(0);
  const result =
    a && b
      ? 'Draw'
      : a
        ? 'CPU wins'
        : b
          ? 'Human wins'
          : !which
            ? 'Next round'
            : lead === 0
              ? 'Draw'
              : lead > 0
                ? 'Human wins'
                : 'CPU wins';
  function reset() {
    seek(0);
    pick(0);
    left(false);
    right(false);
    change(2);
  }
  return (
    <Lab
      title="Finish both attempts before you decide"
      reset={reset}
      result={
        at === 0
          ? 'Set up a match. Try making both sides lose the final round, with the human ahead on lines.'
          : at === 1
            ? 'The first lock is known. You still owe the right side an attempt.'
            : `${result}. ${a || b ? 'Survival is checked first.' : which ? 'Both survived the limit. Now compare lines.' : 'The clock still has a round left.'}`
      }
    >
      <Choices
        options={['Round 11', 'Round 12']}
        current={which}
        select={(n) => {
          pick(n);
          seek(0);
        }}
      />
      <Range
        label="Human lead"
        min={-5}
        max={5}
        value={lead}
        unit=" lines"
        onChange={(n) => {
          change(n);
          seek(0);
        }}
      />
      <div className="row-lab">
        {['Human', 'CPU'].map((name, i) => {
          const out = i ? b : a,
            known = at > i;
          return (
            <div key={name}>
              <label>
                <input
                  type="checkbox"
                  checked={out}
                  onChange={() => {
                    seek(0);
                    if (i) right(!b);
                    else left(!a);
                  }}
                />
                {name} loses
              </label>
              <strong>{known ? (out ? 'Out' : 'Survived') : 'Pending'}</strong>
            </div>
          );
        })}
      </div>
      <Steps max={2} at={at} seek={seek} label={at ? 'Settle CPU' : 'Lock human'} />
    </Lab>
  );
}
