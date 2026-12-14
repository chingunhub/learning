import { useState } from 'react';
import { Lab, Matrix } from './Lab';
import { Chip, Choices, Range } from './LabWidgets';

// Enumerate the whole choice tree. Six or twenty-seven paths, with no sampling noise.
function shufflePaths(any: boolean) {
  const byOrder = new Map<string, number[][]>();
  function visit(list: string[], i: number, path: number[]) {
    if (i < Number(!any)) {
      const key = list.join('');
      if (!byOrder.has(key)) byOrder.set(key, []);
      byOrder.get(key)!.push(path);
      return;
    }
    for (let j = 0; j <= (any ? 2 : i); j++) {
      const copy = list.slice();
      [copy[i], copy[j]] = [copy[j], copy[i]];
      visit(copy, i - 1, [...path, j]);
    }
  }
  visit(['I', 'O', 'T'], 2, []);
  return Array.from(byOrder.entries()).sort(([a], [b]) => a.localeCompare(b));
}
const trees = [shufflePaths(false), shufflePaths(true)];
export function Shuffle() {
  const [which, change] = useState(1),
    [index, pick] = useState(0);
  const tree = trees[which],
    total = tree.reduce((n, [, paths]) => n + paths.length, 0);
  const [order, routes] = tree[index];
  return (
    <Lab
      title="Count every way to deal three pieces"
      reset={() => {
        change(1);
        pick(0);
      }}
      result={`${routes.length} of ${total} paths lead to ${order}. ${
        which
          ? 'There are 3 choices at each of 3 swaps. Look for two bars of different lengths.'
          : 'The legal range shrinks. Each of the six orders has exactly one route.'
      }`}
    >
      <Choices options={['Pick through i', 'Pick anywhere']} current={which} select={change} />
      <div className="lab-pair">
        <div className="bag-histogram">
          {tree.map(([key, ways], i) => (
            <button key={key} onClick={() => pick(i)} aria-pressed={i === index}>
              <span>{key}</span>
              <span>
                <i style={{ width: (ways.length / total) * 450 + '%' }} />
              </span>
              <b>{((ways.length / total) * 100).toFixed(1)}%</b>
            </button>
          ))}
        </div>
        <div className="lab-options">
          <strong>From IOT to {order}</strong>
          <span>Indices picked for swaps at {which ? '2, 1, 0' : '2, 1'}</span>
          <div className="route-tags">
            {routes.map((p) => (
              <code key={p.join()}>{p.join(' → ')}</code>
            ))}
          </div>
          <span>Each route has a 1 in {total} chance.</span>
        </div>
      </div>
    </Lab>
  );
}

const firstDeal = {
  inPlay: 'S',
  held: '',
  canHold: true,
  cursor: 0,
  played: '',
  message: 'Try to play I first, then S. Leave T in the pocket with O in play.',
};
const deck = 'ITOJZLS';
function deal(state: typeof firstDeal, hold: boolean) {
  if (hold && !state.canHold)
    return {
      ...state,
      message: 'Refused. No piece has landed since the last hold. The queue stays where it was.',
    };
  const swap = hold && !!state.held;
  const inPlay = swap ? state.held : deck[state.cursor % deck.length];
  const held = hold ? state.inPlay : state.held;
  const played = hold ? state.played : state.played + state.inPlay;
  const cursor = state.cursor + Number(!swap);
  const success = played === 'IS' && held === 'T' && inPlay === 'O';
  const message = success
    ? 'Solved. Only three draws from the queue, because swapping T for S consumed nothing.'
    : !'IS'.startsWith(played)
      ? 'That landing changes the order. Undo a step or keep experimenting.'
      : swap
        ? 'Both letters traded places. The next piece is still first in line.'
        : hold
          ? 'Empty pocket. Store the active letter and draw one fresh piece.'
          : 'The landing reopens the pocket. The queue moved by one.';
  return { inPlay, held, canHold: !hold, cursor, played, message };
}
export function Pocket() {
  const [stack, set] = useState([firstDeal]);
  const state = stack[stack.length - 1];
  const next = Array.from({ length: 3 }, (_, i) => deck[(state.cursor + i) % deck.length]);
  const play = (hold: boolean) => set([...stack.slice(-23), deal(state, hold)]);
  return (
    <Lab title="Land I, S in that order" reset={() => set([firstDeal])} result={state.message}>
      <div className="deal-rack">
        <div>
          <span>Pocket</span>
          <Chip piece={state.held} dim={!state.canHold} />
          <strong>{state.canHold ? 'Open' : 'Used'}</strong>
        </div>
        <div>
          <span>In play</span>
          <Chip piece={state.inPlay} />
          <strong>{state.inPlay}</strong>
        </div>
        <div>
          <span>Next</span>
          <div>
            {next.map((p, i) => (
              <Chip key={i} piece={p} />
            ))}
          </div>
          <strong>Drawn {state.cursor}</strong>
        </div>
      </div>
      <div className="lab-actions">
        <span>Landed</span>
        <code>{state.played.slice(-12) || '–'}</code>
        <span>Goal</span>
        <code>I S</code>
      </div>
      <div className="lab-actions">
        <button type="button" className="btn small" onClick={() => play(true)}>
          Hold
        </button>
        <button type="button" className="btn primary small" onClick={() => play(false)}>
          Land {state.inPlay}
        </button>
        <button
          type="button"
          className="btn small"
          disabled={stack.length === 1}
          onClick={() => set(stack.slice(0, -1))}
        >
          Undo
        </button>
      </div>
    </Lab>
  );
}

const floor = [
  '.......',
  '.......',
  '.......',
  '.......',
  '.......',
  '...JJ..',
  '....J..',
  '....J..',
  'LL....S',
  'LLLL.SS',
];
export function Ghost() {
  const [col, move] = useState(2),
    [row, probe] = useState(0);
  const grid = floor.map((r) => [...r]);
  const cells = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, 2],
  ];
  const fits = (r: number) => cells.every(([dy, dx]) => grid[r + dy]?.[col + dx] === '.');
  let distance = 0;
  while (fits(distance + 1)) distance++;
  const fitsAlone = fits(row);
  const marks = cells.map(([dy, dx]) => [row + dy, col + dx].join(','));
  for (const [dy, dx] of cells) grid[row + dy][col + dx] = grid[row + dy][col + dx] === '.' ? 'T' : '!';
  return (
    <Lab
      title="Can a ghost fall through a shelf?"
      reset={() => {
        move(2);
        probe(0);
      }}
      result={`First collision at row ${distance + 1}. Drop by ${distance} rows. ${
        row > distance && fitsAlone
          ? 'This test position fits, but a straight drop from the top cannot get here.'
          : !fitsAlone
            ? 'Reject this test position. Stop on the last one that fit.'
            : row === distance
              ? 'This is where a hard drop should land.'
              : 'The next row down still fits.'
      }`}
    >
      <div className="lab-pair">
        <Matrix
          rows={grid.map((r) => r.join(''))}
          name="T at probe row, with crosses at collisions"
          size={25}
          marked={marks}
        />
        <div className="lab-options">
          <span>Leave the piece at the top. Slide a copy down to test it.</span>
          <Range label="Column" max={4} value={col} onChange={move} />
          <Range label="Test row" max={8} value={row} onChange={probe} />
          <span>
            Fits here <b>{String(fitsAlone)}</b>
          </span>
          <span>
            Can fall here <b>{String(row <= distance)}</b>
          </span>
          <button className="btn small" onClick={() => probe(distance)}>
            Find the ghost
          </button>
          <button
            className="btn small"
            onClick={() => {
              move(1);
              probe(6);
            }}
          >
            Try the gap below
          </button>
        </div>
      </div>
    </Lab>
  );
}

function Repeat({ instant }: { instant: boolean }) {
  const [delay, setDelay] = useState(instant ? 100 : 170),
    [interval, setIntervalMs] = useState(instant ? 0 : 50);
  const [at, setAt] = useState(instant ? 140 : 300);
  const taps = [0];
  if (interval > 0) for (let t = delay; t <= 600; t += interval) taps.push(t);
  else taps.push(delay);
  const fired = taps.filter((t) => t <= at);
  const full = interval === 0 && at >= delay;
  const steps = full ? 9 : Math.min(9, fired.length);
  const timer = full ? delay : at - interval * (fired.length - 1);
  function reset() {
    setDelay(instant ? 100 : 170);
    setIntervalMs(instant ? 0 : 50);
    setAt(instant ? 140 : 300);
  }
  return (
    <Lab
      title={instant ? 'Give zero a meaning' : 'Hold right, one millisecond at a time'}
      reset={reset}
      result={
        at < delay
          ? `The first tap moved one column. ${delay - at} ms until the first repeat.`
          : full
            ? `At ${delay} ms the piece slid to the wall. The timer stays charged at ${timer} ms. A new piece can slide on the very next update.`
            : `${fired.length} move requests including the tap. ${steps === 9 ? 'At the wall, later requests are refused.' : ''} The timer has ${timer} ms. ${delay - timer} ms until the next repeat.`
      }
    >
      <div className="repeat-demo">
        <Matrix
          rows={['.'.repeat(steps) + 'T' + '.'.repeat(9 - steps)]}
          size={42}
          name={`Moving right at column ${steps}`}
        />
        <div className="lab-track" aria-label="Key press and repeats over 600 ms">
          <div style={{ width: at / 6 + '%' }} />
          {taps.map((t, i) => (
            <i key={i} data-fired={t <= at} style={{ left: t / 6 + '%' }} title={t + ' ms'} />
          ))}
          <b style={{ left: at / 6 + '%' }} />
        </div>
        <Range label="Held" value={at} onChange={setAt} max={600} unit=" ms" />
        <Range label="Delay" value={delay} onChange={setDelay} min={100} max={300} step={5} unit=" ms" />
        <Range
          label="Interval"
          value={interval}
          onChange={setIntervalMs}
          min={instant ? 0 : 10}
          max={100}
          step={5}
          unit=" ms"
        />
      </div>
      <div className="lab-actions">
        <button className="btn small" onClick={() => setAt(delay - 1)}>
          Just before
        </button>
        <button className="btn small" onClick={() => setAt(delay)}>
          First repeat
        </button>
        <button className="btn small" disabled={at === 600} onClick={() => setAt(Math.min(at + 16, 600))}>
          +16 ms
        </button>
      </div>
    </Lab>
  );
}
export function Timing() {
  return <Repeat instant={false} />;
}
export function Instant() {
  return <Repeat instant />;
}
