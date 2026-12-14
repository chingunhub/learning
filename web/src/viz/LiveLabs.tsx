import { useState } from 'react';
import { cast, Mascot } from '../components/Mascot';
import { Lab, Matrix } from './Lab';
import { Choices, Steps } from './LabWidgets';
import { Listen } from './Listen';

const visitors = ['master', 'perfect', 'counter', 'wide'] as const;

export function RoomMap() {
  const [from, source] = useState(0),
    [claim, setClaim] = useState(1),
    [number, sendTo] = useState(0);
  const [inbox, deliver] = useState([0, 0, 0, 0]),
    [stamp, hit] = useState(0);
  const [message, explain] = useState('');
  const room = Math.floor(from / 2),
    real = from % 2;
  const matches = number === room;
  function send() {
    hit((n) => n + 1);
    if (!matches) {
      explain(
        'Refused. The connection is in round ' + (room + 1) + '. No other room gets a chance to answer.',
      );
      return;
    }
    deliver(inbox.map((n, i) => (i === from ? n + 1 : n)));
    explain(
      cast[visitors[from]].name +
        ' moved in room ' +
        (room + 1) +
        ' at seat ' +
        real +
        '. ' +
        (claim === real
          ? 'The ID selected the seat.'
          : 'The claimed seat ' + claim + ' in the message had no effect.'),
    );
  }
  return (
    <Lab
      title="Follow the connection"
      reset={() => {
        source(0);
        setClaim(1);
        sendTo(0);
        deliver([0, 0, 0, 0]);
        hit(0);
        explain('');
      }}
      result={message || 'Choose a connection above the wire. The message below it tries to move a piece.'}
    >
      <div className="wire-line">
        {visitors.map((face, i) => (
          <button
            key={face}
            type="button"
            aria-pressed={from === i}
            onClick={() => {
              source(i);
              explain('');
            }}
          >
            <Mascot face={face} size={46} mood={from === i ? 'focus' : 'idle'} />
            <b>{cast[face].name}</b>
            <span>
              Room {1 + Math.floor(i / 2)} · {i % 2}
            </span>
          </button>
        ))}
      </div>
      <div className="lab-actions">
        <Choices
          options={['Round 1', 'Round 2']}
          label="Round on packet"
          current={number}
          select={(n) => {
            sendTo(n);
            explain('');
          }}
        />
        <Choices
          options={['Claim 0', 'Claim 1']}
          label="Seat on packet"
          current={claim}
          select={(n) => {
            setClaim(n);
            explain('');
          }}
        />
        <button type="button" className="btn primary small" onClick={send}>
          Send →
        </button>
      </div>
      <div className="route-film">
        <svg
          viewBox="0 0 480 112"
          aria-label="A route passes through the director before reaching either room"
          role="img"
        >
          {[0, 1, 2, 3].map((i) => {
            const x = 60 + i * 120,
              mid = i < 2 ? 120 : 360;
            const line = 'M' + x + ' 0 Q' + x + ' 24 ' + mid + ' 24 V65 Q' + mid + ' 87 ' + x + ' 87 V112';
            const stroke = from !== i ? '#354460' : matches ? '#88efce' : '#ff9c90';
            return (
              <g key={i}>
                <path d={line} stroke="#354460" strokeWidth="2" fill="none" />
                {from === i && (
                  <path
                    key={stamp}
                    className={message ? 'passing' : ''}
                    d={line}
                    stroke={stroke}
                    pathLength={100}
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray={matches ? '100' : '45 55'}
                    fill="none"
                  />
                )}
              </g>
            );
          })}
          {[0, 1].map((i) => (
            <g key={i} transform={`translate(${i * 240 + 120} 47)`}>
              <rect
                x="-66"
                y="-17"
                width="132"
                height="34"
                rx="9"
                fill="#16253f"
                stroke={i === room ? '#9adcec' : '#384866'}
              />
              <text x="0" y="6" textAnchor="middle" fill="#d1e1fa" fontSize="18">
                {message && !matches && room === i ? 'Refused' : 'Room ' + (i + 1)}
              </text>
            </g>
          ))}
        </svg>
        <div>
          {inbox.map((v, i) => (
            <span key={i}>
              <b>{v}</b> moves
              <br />
              Seat {i % 2}
            </span>
          ))}
        </div>
      </div>
    </Lab>
  );
}

export function SendWindow() {
  const [serial, queue] = useState(0),
    [ack, applied] = useState(0),
    [last, receipt] = useState(0);
  const sent = Math.min(serial, ack + 12);
  const label = (n: number) =>
    n <= ack ? 'Played' : n <= last ? 'Received' : n <= sent ? 'Sent' : n <= serial ? 'Waiting' : 'Empty';
  return (
    <Lab
      title="Make the window slide"
      reset={() => {
        queue(0);
        applied(0);
        receipt(0);
      }}
      result={
        serial === 0
          ? 'Try a burst of 16 keys. The server has room for twelve.'
          : sent < serial
            ? 'Keys ' +
              (ack + 1) +
              '–' +
              sent +
              ' occupy the window. ' +
              (serial - sent) +
              ' waiting. ' +
              (serial - ack) +
              ' still matter to prediction.'
            : ack === serial
              ? 'Every command has been applied. Nothing left to predict.'
              : last -
                ack +
                ' in the server queue. ' +
                (sent - last) +
                ' still on their way. ' +
                (serial - ack) +
                ' still matter to prediction.'
      }
    >
      <div className="lab-actions">
        <button
          className="btn small"
          type="button"
          disabled={serial >= 24}
          onClick={() => queue(Math.min(24, serial + 16))}
        >
          {serial ? 'More keys' : 'Send 16'}
        </button>
        <button className="btn small" type="button" disabled={last === sent} onClick={() => receipt(sent)}>
          Receive
        </button>
        <button className="btn small" type="button" disabled={last === ack} onClick={() => applied(ack + 1)}>
          Play one
        </button>
        <button className="btn small" type="button" disabled={last === ack} onClick={() => applied(last)}>
          Play all received
        </button>
      </div>
      <div className="uplink-tape">
        {Array.from({ length: 24 }, (_, i) => (
          <div
            key={i}
            data-stage={label(i + 1)}
            data-inside={i >= ack && i < ack + 12}
            aria-label={'Command ' + (i + 1) + ' · ' + label(i + 1)}
            title={label(i + 1)}
          >
            {i + 1}
          </div>
        ))}
      </div>
      <div className="uplink-key">
        {['Played', 'Received', 'Sent', 'Waiting'].map((word) => (
          <span key={word}>
            <i data-stage={word} />
            {word}
          </span>
        ))}
      </div>
      <div className="lab-actions">
        <span className="lab-count">
          ack {ack} · last {last} · serial {serial} · edge {ack + 12}
        </span>
      </div>
    </Lab>
  );
}

function poseGrid(col: number, row: number) {
  const cells = Array.from({ length: 4 }, () => Array(10).fill('.'));
  cells[2][6] = 'O';
  cells[3][6] = 'O';
  cells[3][7] = 'O';
  cells[row][col + 1] = 'T';
  for (let j = 0; j < 3; j++) cells[row + 1][col + j] = 'T';
  return cells.map((r) => r.join(''));
}

export function PoseGuess() {
  const [step, seek] = useState(0),
    [base, mode] = useState(0),
    [late, change] = useState(0);
  const sent = Math.min(step, 2),
    ack = Math.max(0, step - 2),
    pending = sent - ack;
  const fell = late && ack > 0 ? 1 : 0;
  const actual = 3 + (fell ? 0 : ack);
  const local = base && step === 3 ? 6 : fell ? 3 : actual + pending;
  const label = ['At spawn', 'Right #1', 'Right #2', 'Reply for #1', 'Reply for #2'][step];
  return (
    <Lab
      title="Which picture do you start from?"
      reset={() => {
        seek(0);
        mode(0);
        change(0);
      }}
      result={
        step === 4
          ? 'Both show column ' + actual + '. All keys have been accounted for.'
          : step === 3
            ? base
              ? 'Wrong. The last drawing already included both keys. Replaying #2 on it invents a third move.'
              : fell
                ? 'Gravity moved the T down. Both right moves meet the yellow wall. Rebuild from the reply at column 3.'
                : 'The reply shows column 4. Replaying just #2 gives column 5. The T stays still on screen.'
            : label +
              '. ' +
              pending +
              ' unplayed. Column ' +
              actual +
              ' in the picture, ' +
              local +
              ' on screen.'
      }
    >
      <Choices options={['Start from reply', 'Start from drawing']} current={base} select={mode} />
      <div className="row-lab flight-pair">
        <div>
          <Matrix rows={poseGrid(actual, fell)} name="Last reply" size={30} />
          <span>Reply · col {actual}</span>
        </div>
        <div>
          <Matrix rows={poseGrid(local, base && step === 3 ? 0 : fell)} name="Your drawing" size={30} />
          <span>
            Draw · col <b>{local}</b>
          </span>
        </div>
      </div>
      <Choices options={['Both moves fit', 'Gravity first']} current={late} select={change} />
      <Steps
        at={step}
        max={4}
        seek={seek}
        label={['Right #1', 'Right #2', 'Reply #1', 'Reply #2', 'Done'][step]}
      />
    </Lab>
  );
}

const frames = [[1], [1, 2, 3], [3], [3, 4]];
export function OneChime() {
  const [filter, choose] = useState(1),
    [late, join] = useState(0);
  let highest = 0;
  const replay = frames.map((batch, i) =>
    batch.map((n, j) => {
      const mute = !!late && i < 2;
      const sound = !mute && (!filter || n > highest);
      highest = Math.max(n, highest);
      return { id: n, sound, mute, at: i * 410 + 105 * j };
    }),
  );
  const score = replay
    .flat()
    .filter((d) => d.sound)
    .map((d) => ({
      at: d.at,
      hz: [220, 330, 440, 660][d.id - 1],
      ms: 355,
      type: 'triangle' as const,
      peak: 0.1,
    }));
  return (
    <Lab
      title="Four hits, how many notes?"
      reset={() => {
        choose(1);
        join(0);
      }}
      result={
        score.length +
        ' audible events from ' +
        (late ? 'a join after #3.' : 'the start.') +
        ' ' +
        (filter
          ? 'Gold notes play once. Grey copies only update the picture.'
          : 'The high note repeats each time the same event arrives.')
      }
    >
      <Choices options={['Play everything', 'Check the ID']} current={filter} select={choose} />
      <div className="event-roll">
        {replay.map((batch, i) => (
          <div key={i}>
            <span>{late && i < 2 ? 'Quiet' : 'View ' + (i + 1)}</span>
            {batch.map(({ id, sound }) => (
              <b key={id} aria-label={'Event ' + id + (sound ? ' plays' : ' skipped')} data-note={sound}>
                #{id}
              </b>
            ))}
          </div>
        ))}
      </div>
      <Choices options={['From the start', 'Late arrival']} current={late} select={join} />
      <Listen
        score={score}
        caption={score.length + (score.length === 1 ? ' tone' : ' tones') + ' · four pictures'}
      />
    </Lab>
  );
}

export function GalleryDesk() {
  const [role, choose] = useState(0),
    [game, pick] = useState(0),
    [access, check] = useState(0);
  const [view, watch] = useState(-1);
  const viewers = ['Visitor', 'Queued', 'Player'],
    list = ['Public', 'Code LAKE', 'Lobby', 'Finished'];
  const [message, explain] = useState('');
  function clear() {
    watch(-1);
    explain('');
  }
  function attempt() {
    if (role !== 0)
      explain('Busy. ' + (role === 1 ? 'Leave the waiting line first.' : 'You already have a seat.'));
    else if (game !== 0 && access === 0)
      explain('Denied. ' + list[game] + ' is outside the public live directory.');
    else {
      watch(game);
      explain(
        game
          ? 'A guessed number just opened ' + list[game] + '. The check was missing from the server.'
          : 'Watching match 1. A view is not a place in the roster. Try a drop.',
      );
    }
  }
  return (
    <Lab
      title="Guess a room number"
      reset={() => {
        choose(0);
        pick(0);
        check(0);
        clear();
      }}
      result={message || 'The directory shows match 1. Try to watch room 2 by sending its number directly.'}
    >
      <Choices
        label="Visitor"
        options={viewers}
        current={role}
        select={(i) => {
          choose(i);
          clear();
        }}
      />
      <div className="wire-line">
        {list.map((name, i) => (
          <button
            key={name}
            className="gallery-seat"
            aria-pressed={game === i}
            type="button"
            onClick={() => {
              pick(i);
              explain('');
            }}
          >
            <span>#{i + 1}</span>
            <Mascot face={visitors[i]} size={46} mood={view === i ? 'bliss' : 'idle'} />
            <b>{name}</b>
            <span>{view === i ? 'Watching' : i ? 'Hidden' : 'Listed'}</span>
          </button>
        ))}
      </div>
      <Choices
        options={['Verify on server', 'Only hide in list']}
        current={access}
        select={(i) => {
          check(i);
          clear();
        }}
      />
      <div className="lab-actions">
        <button type="button" className="btn small primary" onClick={attempt}>
          Watch #{game + 1}
        </button>
        <button
          type="button"
          className="btn small"
          disabled={view < 0}
          onClick={() => explain('Refused. You can see room ' + (view + 1) + ', but have no seat in it.')}
        >
          Drop
        </button>
        <button
          type="button"
          className="btn small"
          disabled={view < 0}
          onClick={() => {
            clear();
            explain('View closed. Both players continue.');
          }}
        >
          Leave
        </button>
      </div>
    </Lab>
  );
}
