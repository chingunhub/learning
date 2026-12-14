import { useState } from 'react';
import { Lab } from './Lab';
import { Choices, Range } from './LabWidgets';
import { Mascot, cast } from '../components/Mascot';

const circle = ['perfect', 'wide', 'counter', 'stacker'] as const;
export function Aim() {
  const [policy, change] = useState(0),
    [placed, lock] = useState(0);
  const [removed, eliminate] = useState<number[]>([]);
  const rivals = circle.map((_, i) => i).filter((i) => !removed.includes(i));
  const k = rivals.length ? Math.floor(placed / 3) % rivals.length : 0;
  const order = rivals.slice(k).concat(rivals.slice(0, k));
  const sent = [14, 29, 15, 21],
    incoming = [6, 4, 9, 2],
    ours = [3, 1, 7, 2];
  const value = (i: number) => [0, sent[i], -incoming[i], ours[i]][policy];
  const best = order.length ? order.reduce((a, b) => (value(a) >= value(b) ? a : b)) : -1;
  const desc = [
    'comes first in the rotated order',
    'has sent the most rows',
    'has the least incoming garbage',
    'has the most rows in your queue',
  ];
  return (
    <Lab
      title="Change the destination"
      reset={() => {
        lock(0);
        eliminate([]);
        change(0);
      }}
      result={
        best < 0
          ? 'No legal rival. Return −1.'
          : cast[circle[best]].name +
            ' ' +
            desc[policy] +
            '. Order · ' +
            order.map((i) => cast[circle[i]].name).join(', ') +
            '.'
      }
    >
      <Choices options={['Cycle', 'Leader', 'Spread', 'Return']} current={policy} select={change} />
      <div className="four-bots">
        {circle.map((face, i) => (
          <div key={face} className={i === best ? 'chosen' : removed.includes(i) ? 'removed' : ''}>
            <Mascot
              face={face}
              size={55}
              mood={removed.includes(i) ? 'stun' : i === best ? 'focus' : 'idle'}
            />
            <b>{cast[face].name}</b>
            <span>{sent[i]} sent</span>
            <span>{incoming[i]} in</span>
            <span>{ours[i]} to you</span>
          </div>
        ))}
      </div>
      <div className="lab-actions">
        <button className="btn small" onClick={() => lock(placed + 3)}>
          Place three
        </button>
        <button className="btn small" disabled={best < 0} onClick={() => eliminate([...removed, best])}>
          Eliminate target
        </button>
        <span className="lab-count">{placed} placed</span>
      </div>
    </Lab>
  );
}
export function Ties() {
  const [picked, select] = useState<number[]>([0, 2]),
    [ranks, save] = useState<number[]>([0, 0, 0, 0]);
  const [tick, count] = useState(0);
  const surplus = ranks.filter((r) => !r).length - picked.length;
  const end = ranks.every(Boolean);
  function settle(separate: boolean) {
    const next = ranks.slice();
    for (const [n, i] of picked.entries()) next[i] = surplus + 1 + (separate ? picked.length - 1 - n : 0);
    if (surplus === 1) next[next.indexOf(0)] = 1;
    save(next);
    select([]);
    count(tick + (separate ? picked.length : 1));
  }
  return (
    <Lab
      title="Two exits, one frame"
      reset={() => {
        save([0, 0, 0, 0]);
        select([0, 2]);
        count(0);
      }}
      result={
        end
          ? ranks.filter((n) => n === 1).length > 1
            ? 'Draw. The last boards left together.'
            : 'One survivor after ' + tick + ' elimination frames.'
          : picked.length
            ? picked.length + ' leaving. If they fall together, they share place ' + (surplus + 1) + '.'
            : 'Frame ' + tick + ' complete. Select the next boards to fall.'
      }
    >
      <div className="four-bots">
        {circle.map((face, i) => (
          <button
            className="btn"
            key={face}
            disabled={!!ranks[i]}
            aria-pressed={picked.includes(i)}
            onClick={() => select(picked.includes(i) ? picked.filter((n) => n !== i) : [...picked, i])}
          >
            <Mascot
              face={face}
              size={54}
              mood={ranks[i] === 1 ? 'bliss' : ranks[i] ? 'stun' : picked.includes(i) ? 'focus' : 'idle'}
            />
            <b>{cast[face].name}</b>
            <span>{ranks[i] ? '#' + ranks[i] : picked.includes(i) ? 'Leaving' : 'Alive'}</span>
          </button>
        ))}
      </div>
      <div className="lab-actions">
        <button className="btn primary small" disabled={!picked.length} onClick={() => settle(false)}>
          Same frame
        </button>
        <button className="btn small" disabled={picked.length < 2 || !surplus} onClick={() => settle(true)}>
          One at a time
        </button>
      </div>
      <span className="lab-count">Choose boards in order. A solo survivor wins immediately.</span>
    </Lab>
  );
}

export function Scorecard() {
  const [clock, advance] = useState(60),
    [metric, view] = useState(0);
  const [freeze, capture] = useState(true);
  const ledger = [
    { face: 'master' as const, sent: 50, blocked: 2, time: 45 },
    { face: 'counter' as const, sent: 30, blocked: 34, time: 60 },
  ];
  const values = ledger.map((s) =>
    metric === 0 ? s.sent : metric === 1 ? s.sent + s.blocked : (s.sent * 60) / (freeze ? s.time : clock),
  );
  const best = values[0] > values[1] ? 0 : 1;
  return (
    <Lab
      title="A spectator stops playing"
      reset={() => {
        advance(60);
        view(0);
        capture(true);
      }}
      result={
        metric < 2
          ? cast[ledger[best].face].name +
            ' leads on ' +
            (metric ? 'generated power.' : 'delivered lines.') +
            ' Counter survives the full minute.'
          : freeze
            ? 'The rates only include time each player spent in the match. Try extending the replay.'
            : 'The replay clock keeps running after play ends. It makes the players look slower.'
      }
    >
      <Choices options={['Sent', 'Generated', 'APM']} current={metric} select={view} />
      <div className="race-chart">
        {ledger.map(({ face }, i) => (
          <div key={face}>
            <Mascot face={face} size={50} mood={i === best ? 'smug' : 'focus'} />
            <b>{cast[face].name}</b>
            <div className="race-track">
              <i style={{ width: values[i] + '%', background: cast[face].color }} />
            </div>
            <b>{Math.round(values[i] * 10) / 10}</b>
          </div>
        ))}
      </div>
      <div className="lab-pair">
        <Range
          label="Replay"
          min={60}
          max={150}
          value={clock}
          onChange={(n) => {
            advance(n);
            view(2);
          }}
          unit=" s"
        />
        <label>
          <input
            type="checkbox"
            checked={freeze}
            onChange={() => {
              capture(!freeze);
              view(2);
            }}
          />{' '}
          Stop clocks on exit
        </label>
      </div>
      <span className="lab-count">
        Master blocked 2 and exited at 45 s. Counter blocked 34 and finished at 60 s. No wasted attacks.
      </span>
    </Lab>
  );
}
