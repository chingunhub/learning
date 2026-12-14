import { useState } from 'react';
import { Mascot } from '../components/Mascot';
import { Lab, Matrix } from './Lab';
import { Choices, Range, Steps } from './LabWidgets';

export function SeatTicket() {
  const [time, move] = useState(0),
    [until, hold] = useState<number | null>(null);
  const [seat, assign] = useState(0),
    [winner, claim] = useState(0);
  const [note, tell] = useState('');
  const due = until !== null && time >= until;
  function use(number: number) {
    if (winner || seat) tell('Already spent. Window ' + winner + ' holds a fresh ticket.');
    else if (until === null) tell('The seat is connected. A claim cannot move it.');
    else if (due) tell('Too late. The seat is still listed but the deadline has passed.');
    else {
      assign(1);
      claim(number);
      hold(null);
      tell('Window ' + number + ' returns. The old ticket was consumed. Try the other window now.');
    }
  }
  return (
    <Lab
      title="Two claims, one ticket"
      reset={() => {
        move(0);
        hold(null);
        assign(0);
        claim(0);
        tell('');
      }}
      result={note || 'Disconnect Perfect. Both example windows hold a copy of the same original ticket.'}
    >
      <div className="seat-strip">
        <Mascot face="perfect" size={74} mood={due ? 'stun' : until === null ? 'idle' : 'focus'} />
        <div>
          <span>
            {winner
              ? 'Window ' + winner
              : until === null
                ? 'Connected'
                : due
                  ? 'Due for cleanup'
                  : 'Holding seat'}
          </span>
          <b>
            Ticket {seat ? 'B' : 'A'} · {time} ms
          </b>
          <progress
            value={until === null ? 8000 : Math.max(0, until - time)}
            max={8000}
            aria-label="Remaining return time"
          />
        </div>
      </div>
      <div className="lab-actions">
        <button
          className="btn small"
          type="button"
          disabled={until !== null || !!winner}
          onClick={() => {
            hold(8000);
            tell('Try either copy before 8,000 ms. Or step to the deadline.');
          }}
        >
          Disconnect
        </button>
        {[2000, 7999, 8000].map((n) => (
          <button
            key={n}
            className="btn small"
            type="button"
            disabled={time >= n || until === null}
            onClick={() => {
              move(n);
              tell(n >= 8000 ? 'Deadline reached. Try a claim before the sweep.' : 8000 - n + ' ms left.');
            }}
          >
            {n} ms
          </button>
        ))}
      </div>
      <div className="wire-line duo">
        {[1, 2].map((n) => (
          <button key={n} type="button" aria-pressed={winner === n} onClick={() => use(n)}>
            <b>Window {n}</b>
            <span>Claim A</span>
          </button>
        ))}
      </div>
    </Lab>
  );
}

function missingRow(ms: number, fixes: boolean[]) {
  const carried = !fixes[1] && ms >= 20;
  const drop = !fixes[2] && ms >= (carried ? 40 : 20);
  const x = Math.min(carried ? 7 : 8, 3 + (fixes[0] || drop ? 0 : Math.floor(ms / 160)));
  const y = drop ? 5 : Math.floor(ms / 400);
  const floor = Array.from({ length: 7 }, () => Array(10).fill('.'));
  if (carried) {
    floor[y][x + 1] = floor[y + 1][x] = floor[y + 1][x + 1] = floor[y + 1][x + 2] = 'T';
  } else {
    floor[y][x] = floor[y][x + 1] = floor[y + 1][x] = floor[y + 1][x + 1] = 'O';
  }
  if (drop) floor[0][4] = floor[0][5] = floor[1][3] = floor[1][4] = 'S';
  return floor.map((row) => row.join(''));
}
export function LostKey() {
  const [ms, seek] = useState(960);
  const [guards, set] = useState([false, false, false]);
  const advanced = ms >= 20;
  const queued = !guards[2] && ms >= (!guards[1] ? 40 : 20);
  const switched = !guards[1] && advanced;
  return (
    <Lab
      title="What can still move the piece?"
      reset={() => {
        seek(960);
        set([false, false, false]);
      }}
      result={
        queued
          ? 'An old drop reached the game. The next piece has appeared. Clear the mailbox before the next tick.'
          : switched
            ? 'A carried hold changed the piece. The engine still had a command of its own.'
            : !guards[0] && ms >= 160
              ? 'The missing release turned into repeated steps to the right.'
              : guards.every(Boolean)
                ? 'Only gravity can move the piece now. Time keeps passing in both wells.'
                : 'Try advancing past the first tick and watch for an old command.'
      }
    >
      <div className="lab-pair">
        <Matrix
          name="Piece after the connection dropped, slowed handling example"
          rows={missingRow(ms, guards)}
          size={23}
        />
        <div className="lab-options">
          {['Let go of Right', 'Clear carried Hold', 'Clear queued Drop'].map((name, i) => (
            <label key={name}>
              <input
                type="checkbox"
                checked={guards[i]}
                onChange={() => set(guards.map((yes, j) => (j === i ? !yes : yes)))}
              />
              {name}
            </label>
          ))}
          <div className="lab-actions">
            <button type="button" className="btn small" onClick={() => set([true, true, true])}>
              Release all
            </button>
          </div>
        </div>
      </div>
      <Range value={ms} min={0} max={1600} step={20} onChange={seek} label="After cut" unit=" ms" />
    </Lab>
  );
}

const waits = [250, 500, 1000, 2000];
export function RetryClock() {
  const [total, advance] = useState(0),
    [count, number] = useState(0),
    [tag, generation] = useState(0);
  const [job, place] = useState<number | null>(null),
    [old, save] = useState<number | null>(null);
  const [note, tell] = useState('');
  const delay = waits[Math.min(count, 3)];
  function schedule() {
    if (job !== null) {
      tell('Already waiting. This request costs neither time nor a new attempt.');
      return;
    }
    place(tag + 1);
    generation(tag + 1);
    tell('Job ' + (tag + 1) + ' captured tag ' + (tag + 1) + '. The slot is occupied for ' + delay + ' ms.');
  }
  function fail() {
    advance(total + delay);
    place(null);
    number(count + 1);
    tell(
      'Attempt ' + (count + 1) + ' failed. Schedule again to wait ' + waits[Math.min(count + 1, 3)] + ' ms.',
    );
  }
  function discard() {
    save(job);
    place(null);
    number(0);
    generation(tag + 1);
    tell('Callback ' + job + ' was cancelled. Schedule a new one before trying the old callback.');
  }
  return (
    <Lab
      title="Can an old callback still fire?"
      reset={() => {
        advance(0);
        number(0);
        generation(0);
        place(null);
        save(null);
        tell('');
      }}
      result={note || 'Schedule a return. You can fail the attempt or cancel the pending job.'}
    >
      <div className="split-strip">
        <div>
          <span>Elapsed</span>
          <b>{total} ms</b>
        </div>
        <div>
          <span>Tag</span>
          <b>{tag}</b>
        </div>
        <div>
          <span>Waiting</span>
          <b>{job === null ? 'None' : 'Job ' + job}</b>
        </div>
      </div>
      <div className="return-delay">
        {waits.map((n, i) => (
          <div key={n} data-next={n === delay}>
            <span style={{ height: n / 25 + 'px' }} />
            <b>
              {n}
              {i === 3 ? ' +' : ''}
            </b>
          </div>
        ))}
      </div>
      <div className="lab-actions">
        <button className="btn small" type="button" onClick={schedule}>
          Schedule
        </button>
        <button className="btn small" type="button" disabled={job === null} onClick={fail}>
          Run and fail
        </button>
        <button className="btn small" type="button" disabled={job === null} onClick={discard}>
          Cancel job
        </button>
        <button
          className="btn small"
          type="button"
          disabled={old === null}
          onClick={() =>
            tell(
              'Tag ' +
                old +
                ' differs from ' +
                tag +
                '. The old job does nothing.' +
                (job === null ? '' : ' Job ' + job + ' stays scheduled.'),
            )
          }
        >
          Run old callback
        </button>
      </div>
    </Lab>
  );
}

type Exchange = { sent: number[]; blocked: number[]; waiting: number[] };
function play(tick: number, dropB: number): Exchange {
  const sent = [0, 0],
    blocked = [0, 0],
    waiting = [0, 0];
  for (let t = 1; t <= tick; t++) {
    const clears = [t === 3, t === dropB];
    clears.forEach((clear, i) => {
      if (!clear) return;
      blocked[i] = Math.min(4, waiting[i]);
      waiting[i] -= blocked[i];
      sent[i] = 4 - blocked[i];
    });
    clears.forEach((clear, i) => {
      if (clear) waiting[1 - i] += sent[i];
    });
  }
  return { sent, blocked, waiting };
}
function Ledger({ entry, name }: { entry: Exchange; name: string }) {
  return (
    <div className="return-ledger">
      <b>{name}</b>
      <div>
        <span>Seat</span>
        <b>A</b>
        <b>B</b>
      </div>
      {['Sent', 'Blocked', 'Pending'].map((label, i) => {
        const values = [entry.sent, entry.blocked, entry.waiting][i];
        return (
          <div key={label}>
            <span>{label}</span>
            {values.map((v, n) => (
              <b data-lit={v > 0} key={n}>
                {v}
              </b>
            ))}
          </div>
        );
      })}
    </div>
  );
}
export function WireFilm() {
  const [drop, pick] = useState(4),
    [tick, seek] = useState(4);
  const first = drop === 3 ? -1 : Math.min(drop, 3);
  return (
    <Lab
      title="Put one drop on a different tick"
      reset={() => {
        pick(4);
        seek(4);
      }}
      result={
        first < 0
          ? 'Identical inputs and seed. Both recordings give the same result.'
          : tick < first
            ? 'The records still agree at tick ' + tick + '. The next change is at ' + first + '.'
            : 'First difference at tick ' +
              first +
              '. ' +
              (tick < Math.max(drop, 3)
                ? 'One clear is still to come.'
                : 'Both score four lines. In the edited game ' +
                  (drop === 2 ? 'A' : 'B') +
                  ' cancels four instead of sending them.')
      }
    >
      <Choices
        label="Edited drop for B"
        options={['B one early', 'Same tick', 'B one late']}
        current={drop - 2}
        select={(i) => pick(i + 2)}
      />
      <div className="film-ticks">
        {['A', 'B', 'B edit'].map((name, i) => (
          <div key={name}>
            <b>{name}</b>
            {[1, 2, 3, 4, 5].map((t) => (
              <button
                type="button"
                key={t}
                title={'Go to tick ' + t}
                data-fired={(i === 2 ? drop : 3) === t}
                aria-label={name + ' at tick ' + t}
                aria-pressed={t === tick}
                onClick={() => seek(t)}
              >
                {(i === 2 ? drop : 3) === t ? '↓' : t}
              </button>
            ))}
          </div>
        ))}
      </div>
      <div className="film-ledgers">
        <Ledger name="Recorded" entry={play(tick, 3)} />
        <Ledger name="Edited" entry={play(tick, drop)} />
      </div>
      <Steps at={tick} max={5} seek={seek} label="Next tick" />
    </Lab>
  );
}
