import { useState } from 'react';
import { Lab, Matrix } from './Lab';
import { Choices, Range } from './LabWidgets';
import { Mascot, cast, faces } from '../components/Mascot';
import type { Face } from '../art/avatars.js';

export function Message() {
  const [version, invalidate] = useState(1),
    [pending, send] = useState(0),
    [attempt, returnPlan] = useState(false);
  const [ticket, replace] = useState(8);
  const valid = version === 1 && ticket === 8;
  const reset = () => {
    invalidate(1);
    send(0);
    replace(8);
    returnPlan(false);
  };
  const board = (after: boolean) =>
    after ? ['.....', '...T.', '..TTT', 'I...S', 'II..S'] : ['..T..', '.TTT.', 'I...S', 'II..S', 'JJ.JJ'];
  return (
    <Lab
      title="Which side owns the position?"
      reset={reset}
      result={
        attempt
          ? valid
            ? 'Accepted. The input still fits this board.'
            : 'Discarded. ' +
              (ticket !== 8
                ? 'A newer question replaced ticket 8.'
                : 'The floor moved. A new route is required.')
          : pending
            ? 'The pending queue is different. Did the actual landing change?'
            : 'A copy left with ticket 8. Change something, then deliver the answer.'
      }
    >
      <div className="row-lab">
        <div>
          <b>Worker copy</b>
          <Matrix name="Copied board" rows={board(false)} size={24} />
          <span>#8 · v1 · 0 in</span>
        </div>
        <div>
          <b>Live seat</b>
          <Matrix name="Current board" rows={board(version > 1)} size={24} />
          <span>
            #{ticket} · v{version} · {pending} in
          </span>
        </div>
      </div>
      <div className="lab-actions">
        <button
          className="btn small"
          onClick={() => {
            returnPlan(false);
            send(pending + 2);
          }}
        >
          Queue two
        </button>
        <button
          className="btn small"
          disabled={version > 1}
          onClick={() => {
            returnPlan(false);
            invalidate(2);
          }}
        >
          Lower floor
        </button>
        <button
          className="btn small"
          onClick={() => {
            returnPlan(false);
            replace(ticket + 1);
          }}
        >
          Ask again
        </button>
        <button className="btn small primary" onClick={() => returnPlan(true)}>
          Deliver #8
        </button>
      </div>
    </Lab>
  );
}

const three = ['master', 'perfect', 'wide'] as const;
type DispatchState = 'Waiting' | 'Sent' | 'Ready' | 'Collected';
export function Dispatch() {
  const [states, change] = useState<DispatchState[]>(['Waiting', 'Waiting', 'Waiting']);
  const [polls, ask] = useState(1);
  const [answer, act] = useState('A free worker can take the first question.');
  const first = states.indexOf('Waiting');
  function update(i: number, state: DispatchState) {
    change(states.map((s, j) => (i === j ? state : s)));
    act(
      cast[three[i]].name +
        (state === 'Sent'
          ? ' is thinking. Another worker can start right away.'
          : state === 'Ready'
            ? ' answered. The result stays in this slot until the match asks again.'
            : ' collected one pick.'),
    );
  }
  return (
    <Lab
      title="Deliver the second answer first"
      reset={() => {
        change(['Waiting', 'Waiting', 'Waiting']);
        ask(1);
        act('All three jobs are waiting.');
      }}
      result={
        answer +
        ' ' +
        polls +
        ' requests per bot, ' +
        states.filter((s) => s !== 'Collected').length +
        ' slots still occupied.'
      }
    >
      <div className="lane-list">
        {three.map((face, i) => (
          <div key={face}>
            <Mascot
              face={face}
              size={42}
              mood={states[i] === 'Ready' ? 'bliss' : states[i] === 'Sent' ? 'focus' : 'idle'}
            />
            <div>
              <b>{cast[face].name}</b>
              <span>{states[i]}</span>
            </div>
            <button
              className="btn small"
              disabled={states[i] === 'Waiting' || states[i] === 'Collected'}
              onClick={() => update(i, states[i] === 'Sent' ? 'Ready' : 'Collected')}
            >
              {states[i] === 'Ready' ? 'Collect' : 'Deliver'} {i + 1}
            </button>
          </div>
        ))}
      </div>
      <div className="lab-actions">
        <button
          className="btn small"
          disabled={states.some((s) => s === 'Ready' || s === 'Collected')}
          onClick={() => {
            ask(polls + 60);
            act('All three polls reused the existing jobs.');
          }}
        >
          Poll 60 frames
        </button>
        <button className="btn small primary" disabled={first < 0} onClick={() => update(first, 'Sent')}>
          Send next
        </button>
      </div>
    </Lab>
  );
}

export function Lanes() {
  const [workers, allocate] = useState(2),
    [heavy, spend] = useState(16),
    [setup, boot] = useState(4);
  const times = faces.map((f) => (f === 'perfect' ? heavy : f === 'master' ? 9 : f === 'adaptive' ? 7 : 4));
  const ends = Array<number>(workers || 1).fill(workers ? setup : 0);
  const lanes = Array.from(
    { length: ends.length },
    () => [] as { face: Face; start: number; duration: number }[],
  );
  const sum = times.reduce((a, b) => a + b);
  const width = sum + setup;
  faces.forEach((face, index) => {
    const i = ends.indexOf(Math.min(...ends));
    lanes[i].push({ face, start: ends[i], duration: times[index] });
    ends[i] += times[index];
  });
  const wall = Math.max(...ends);
  return (
    <Lab
      title="Spend the same seven searches"
      reset={() => {
        allocate(2);
        spend(16);
        boot(4);
      }}
      result={
        workers
          ? 'All answers in ' +
            wall +
            ' ms. The longest lane sets the finish. The main thread can keep drawing during the search.'
          : 'One uninterrupted ' +
            wall +
            ' ms block on the main thread. That spans ' +
            (wall / 16.67).toFixed(1) +
            ' refresh intervals at 60 Hz.'
      }
    >
      <Choices
        options={['Main thread', '1', '2', '3', '4']}
        current={workers}
        select={allocate}
        label="Worker count"
      />
      <div
        className="lane-chart"
        role="img"
        aria-label={lanes
          .map(
            (row, i) =>
              'Lane ' +
              (i + 1) +
              ' · ' +
              row.map((x) => cast[x.face].name + ' ' + x.duration + ' ms').join(', '),
          )
          .join('. ')}
      >
        {lanes.map((row, i) => (
          <div key={i}>
            <span>{workers ? 'W' + (i + 1) : 'UI'}</span>
            <div>
              {row.map(({ face, start, duration }) => (
                <i
                  key={face}
                  title={cast[face].name + ' · ' + start + '–' + (start + duration) + ' ms'}
                  style={{
                    left: (start / width) * 100 + '%',
                    width: (duration / width) * 100 + '%',
                    background: cast[face].color,
                  }}
                >
                  {face === 'perfect' && duration >= 10 ? 'P' : ''}
                </i>
              ))}
            </div>
            <b>{ends[i]} ms</b>
          </div>
        ))}
      </div>
      <div className="lab-pair">
        <Range label="Perfect" value={heavy} min={4} max={42} onChange={spend} unit=" ms" />
        <Range label="Startup" value={setup} max={20} onChange={boot} unit=" ms" />
      </div>
      <span className="lab-count">
        Pink is Perfect. Lanes start in parallel. Gray space is idle time or startup. Message costs omitted.
      </span>
    </Lab>
  );
}
