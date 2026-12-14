import { useState } from 'react';
import { Mascot, cast } from '../components/Mascot';
import { Lab, Matrix } from './Lab';
import { Choices, Range } from './LabWidgets';
import { PIECE_COLORS } from './GridViz';

const line = ['master', 'perfect', 'speed', 'wide'] as const;
const groups = ['LAKE', 'Public', 'DUNE', 'Public'];
export function LineMatch() {
  const [code, choose] = useState(1);
  const [guess, pick] = useState(-1);
  const [away, drop] = useState<number[]>([]);
  const [edit, mode] = useState(false);
  const first = groups.findIndex((g, i) => g === groups[code] && !away.includes(i));
  return (
    <Lab
      title="Who will play Adaptive?"
      reset={() => {
        choose(1);
        pick(-1);
        drop([]);
        mode(false);
      }}
      result={
        first < 0
          ? 'No one waiting matches this code. Add Adaptive at the end of the line.'
          : edit
            ? 'Tap any player to take them out of the line or put them back.'
            : guess === -1
              ? 'Adaptive chose ' + groups[code] + '. Pick the earliest waiting player who can join.'
              : first === guess
                ? 'Matched with ' + cast[line[first]].name + '. Everyone else keeps their place.'
                : groups[guess] !== groups[code]
                  ? 'Different codes. Blank codes only match other blank codes.'
                  : 'The code matches, but somebody else was here first.'
      }
    >
      <div className="lab-actions">
        <Mascot face="adaptive" size={64} mood={first !== -1 && first === guess ? 'bliss' : 'focus'} />
        <Choices
          label="Arrival code"
          options={groups.slice(0, 3)}
          select={(i) => {
            choose(i);
            pick(-1);
          }}
          current={code}
        />
      </div>
      <div className="wire-line">
        {line.map((face, i) => (
          <button
            key={face}
            type="button"
            disabled={away.includes(i) && !edit}
            aria-pressed={guess === i}
            data-gone={away.includes(i)}
            onClick={() => {
              if (edit) {
                drop(away.includes(i) ? away.filter((n) => n !== i) : [...away, i]);
                pick(-1);
              } else pick(i);
            }}
          >
            <span>{away.includes(i) ? 'Away' : '#' + (1 + i - away.filter((n) => n < i).length)}</span>
            <Mascot face={face} size={52} mood={guess !== i ? 'idle' : first === guess ? 'win' : 'stun'} />
            <b>{cast[face].name}</b>
            <span>{groups[i]}</span>
          </button>
        ))}
      </div>
      <div className="lab-actions">
        <button
          className="btn small"
          type="button"
          aria-pressed={edit}
          onClick={() => {
            mode(!edit);
            pick(-1);
          }}
        >
          {edit ? 'Make a match' : 'Edit line'}
        </button>
      </div>
    </Lab>
  );
}

export function Consent() {
  const [rule, change] = useState(0),
    [votes, approve] = useState([false, false]);
  const [note, show] = useState('');
  const names = ['Duel', 'Zone', 'Crossfire'];
  const locked = votes.every(Boolean);
  const status = locked
    ? 'Live. The host can no longer change ' + names[rule] + '. Reset to try the other order.'
    : note || 'The first seat sets the rules. Confirm a player, then try a different preset.';
  return (
    <Lab
      title="Ready for which game?"
      reset={() => {
        change(0);
        approve([false, false]);
        show('');
      }}
      result={status}
    >
      <div className="lab-actions">
        {names.map((v, i) => (
          <button
            key={v}
            className="btn small"
            type="button"
            disabled={locked}
            aria-pressed={i === rule}
            onClick={() => {
              if (i === rule) {
                show('Same rule. Keep both confirmations.');
                return;
              }
              change(i);
              approve([false, false]);
              show('Changed to ' + v + '. Both players must confirm again.');
            }}
          >
            {v}
          </button>
        ))}
      </div>
      <div className="wire-line duo">
        {(['master', 'perfect'] as const).map((face, i) => (
          <button
            type="button"
            key={face}
            disabled={locked}
            aria-pressed={votes[i]}
            onClick={() => {
              approve(votes.map((yes, n) => (n === i ? !yes : yes)));
              show(votes[i] ? 'That vote is withdrawn.' : 'The other seat can start this round now.');
            }}
          >
            <span>{i ? 'Visitor' : 'Host'}</span>
            <Mascot face={face} size={75} mood={locked ? 'win' : votes[i] ? 'smug' : 'idle'} />
            <b>{votes[i] ? 'Ready' : 'Confirm'}</b>
          </button>
        ))}
      </div>
    </Lab>
  );
}

type Clock = {
  ms: number;
  pending: boolean[];
  fired: boolean[];
  sent: number[];
  incoming: number[];
  blocked: number[];
};
const emptyClock = (): Clock => ({
  ms: 0,
  pending: [false, false],
  fired: [false, false],
  sent: [0, 0],
  incoming: [0, 0],
  blocked: [0, 0],
});

export function TickShare() {
  const [clock, write] = useState(emptyClock);
  function add(dt: number) {
    const c = structuredClone(clock);
    c.ms += Math.min(200, dt);
    if (Math.floor(clock.ms / 20) < Math.floor(c.ms / 20)) {
      for (let i = 0; i < 2; i++)
        if (c.pending[i]) {
          c.blocked[i] = Math.min(4, c.incoming[i]);
          c.incoming[i] -= c.blocked[i];
          c.sent[i] = 4 - c.blocked[i];
          c.fired[i] = true;
        }
      for (let i = 0; i < 2; i++)
        if (c.pending[i]) {
          c.incoming[1 - i] += c.sent[i];
          c.pending[i] = false;
        }
    }
    write(c);
  }
  const result = clock.fired.every(Boolean)
    ? clock.blocked.some((n) => n)
      ? 'Separate ticks. The second player uses all four lines to cancel the earlier attack.'
      : 'One tick. Both players send four before any new lines can cancel.'
    : clock.pending.some(Boolean)
      ? 'Waiting for a whole tick. Both seats can still enter this one.'
      : 'Time advances in 20 ms ticks. Queue a drop on each side and spend a tick.';
  return (
    <Lab title="Twenty milliseconds apart" result={result} reset={() => write(emptyClock())}>
      <div className="split-strip">
        <div>
          <span>Tick</span>
          <b>{Math.floor(clock.ms / 20)}</b>
        </div>
        <div>
          <span>Game</span>
          <b>{clock.ms - (clock.ms % 20)} ms</b>
        </div>
        <div>
          <span>Carry</span>
          <b>{clock.ms % 20} ms</b>
        </div>
      </div>
      <div className="lab-pair tick-pair">
        {['A', 'B'].map((title, i) => (
          <div className="lab-options" key={title}>
            <Matrix
              name={title + ' four-line well'}
              size={15}
              rows={
                clock.fired[i]
                  ? Array(5).fill('..........')
                  : ['OO........', ...Array(4).fill(clock.pending[i] ? 'JJJJJILLLL' : 'JJJJJ.LLLL')]
              }
            />
            <button
              type="button"
              className="btn small"
              disabled={clock.pending[i] || clock.fired[i]}
              onClick={() => write({ ...clock, pending: clock.pending.map((yes, n) => i === n || yes) })}
            >
              {clock.pending[i] ? 'Queued ' : clock.fired[i] ? 'Locked ' : 'Drop '}
              {title}
            </button>
            <div className="ar-receipt">
              <span>Sent</span>
              <b>{clock.sent[i]}</b>
            </div>
            <div className="ar-receipt">
              <span>Blocked</span>
              <b>{clock.blocked[i]}</b>
            </div>
            <div className="ar-receipt">
              <span>Incoming</span>
              <b>{clock.incoming[i]}</b>
            </div>
          </div>
        ))}
      </div>
      <div className="lab-actions">
        {[5, 20, 95, 500].map((n) => (
          <button type="button" className="btn small" key={n} onClick={() => add(n)}>
            +{n} ms
          </button>
        ))}
      </div>
    </Lab>
  );
}

export function AckWire() {
  const [last, receive] = useState(0),
    [ack, consume] = useState(0);
  const [held, save] = useState(false),
    [notice, tell] = useState('');
  const id = ack + 1;
  const count = last - ack;
  const step = (lock: boolean) => {
    if (lock && !held) {
      save(true);
      tell(
        'Gravity locked first. Key ' + id + ' is now in the engine buffer. Supply nothing on the next tick.',
      );
    } else {
      consume(id);
      save(false);
      tell(
        'Key ' +
          id +
          ' was consumed ' +
          (held ? 'from the engine buffer.' : 'directly.') +
          ' Remove it from the mailbox.',
      );
    }
  };
  function reset() {
    receive(0);
    consume(0);
    save(false);
    tell('');
  }
  return (
    <Lab
      title="One command in two places"
      reset={reset}
      result={notice || 'Send two keys. Try an automatic lock on the first tick.'}
    >
      <div className="split-strip">
        <div>
          <span>Last</span>
          <b>{last}</b>
        </div>
        <div>
          <span>Ack</span>
          <b>{ack}</b>
        </div>
        <div>
          <span>To supply</span>
          <b>{held || !count ? '–' : '#' + id}</b>
        </div>
      </div>
      <div className="wire-mail">
        <span>Mailbox</span>
        <div>{count ? Array.from({ length: count }, (_, i) => <b key={id + i}>#{id + i}</b>) : 'Empty'}</div>
        <span>Engine</span>
        <div>{held ? <b>#{id}</b> : 'Empty'}</div>
      </div>
      <div className="lab-actions">
        <button
          type="button"
          className="btn small"
          disabled={count === 12}
          onClick={() => {
            receive(last + 1);
            tell('Queued #' + (last + 1) + '. Ack has not changed.');
          }}
        >
          Send #{last + 1}
        </button>
        <button
          type="button"
          className="btn small"
          disabled={!last}
          onClick={() => tell('Refused. We already received #' + last + '.')}
        >
          Repeat
        </button>
        <button type="button" className="btn small" disabled={!count || held} onClick={() => step(true)}>
          Auto lock
        </button>
        <button type="button" className="btn small primary" disabled={!count} onClick={() => step(false)}>
          Next tick
        </button>
      </div>
    </Lab>
  );
}

const original = ['..........', '...OO.....', '...OO..L..', '....TTTLLL', '#####.####'];
export function PackWire() {
  const [rows, paint] = useState(original);
  const [swatch, select] = useState(0),
    [hz, rate] = useState(25);
  const palette = ['T', 'J', 'S', 'I', '#', '.'];
  const map = { ...PIECE_COLORS, '#': '#66768e' };
  const field = Array(15).fill('..........').concat(rows) as string[];
  const raw = JSON.stringify(
    field.map((s) => [...s].map((c) => (c === '.' ? null : map[c as keyof typeof map]))),
  );
  const after = JSON.stringify(field);
  return (
    <Lab
      title="Count the bytes"
      reset={() => {
        paint(original);
        select(0);
        rate(25);
      }}
      result={
        'Each packed board saves ' +
        (raw.length - after.length) +
        ' bytes. For two boards at ' +
        hz +
        ' updates per second, that saves ' +
        (((raw.length - after.length) * 2 * hz) / 1000).toFixed(1) +
        ' kB/s per viewer. Only the JSON grids are counted.'
      }
    >
      <Choices options={['T', 'J', 'S', 'I', 'Rubble', 'Erase']} current={swatch} select={select} />
      <div className="lab-pair">
        <Matrix
          name="Edit the last five rows"
          rows={rows}
          size={23}
          press={(r, c) =>
            paint(
              rows.map((s, y) =>
                r === y
                  ? s.slice(0, c) + (s[c] === palette[swatch] ? '.' : palette[swatch]) + s.slice(c + 1)
                  : s,
              ),
            )
          }
        />
        <div className="wire-strings">
          {rows.map((s, i) => (
            <span key={i}>{s}</span>
          ))}
        </div>
      </div>
      <div className="split-strip">
        <div>
          <span>Colour grid</span>
          <b>{raw.length} B</b>
        </div>
        <div>
          <span>Row strings</span>
          <b>{after.length} B</b>
        </div>
      </div>
      <Range label="Updates / s" value={hz} min={5} max={50} step={5} onChange={rate} />
    </Lab>
  );
}
