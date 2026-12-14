import { useState } from 'react';
import { Lab, Matrix } from './Lab';
import { Choices, Range } from './LabWidgets';
import { Mascot } from '../components/Mascot';

export function Handshake() {
  const [at, setAt] = useState(0),
    [sent, stamp] = useState<number | null>(null);
  const ready = at >= 230 ? 3 : at >= 170 ? 2 : at >= 80 ? 1 : 0;
  const status = ['Connecting', 'Open', 'Closing', 'Closed'];
  const when = ['new WebSocket', 'open', 'close()', 'close event'];
  const can = sent !== null && sent >= 80 && sent < 170;
  const message =
    sent === null
      ? 'Try sending now. Then move the playhead past the open event.'
      : can
        ? 'Sent at ' + sent + ' ms. The socket was open. We still need a reply to know the message arrived.'
        : 'Refused at ' +
          sent +
          ' ms. ' +
          (sent < 80
            ? 'Wait until the open event.'
            : 'This connection is ending. It cannot accept a new message.');
  return (
    <Lab
      title="When can I send?"
      reset={() => {
        setAt(0);
        stamp(null);
      }}
      result={message}
    >
      <div className="wire-phases">
        {status.map((state, i) => (
          <button
            key={state}
            type="button"
            aria-pressed={i === ready}
            onClick={() => setAt([0, 80, 170, 230][i])}
          >
            <span>{when[i]}</span>
            <b>
              {i} · {state}
            </b>
          </button>
        ))}
      </div>
      <div className="wire-strip" aria-hidden="true">
        <div style={{ left: '32%', width: '36%' }} />
        <i style={{ left: at / 2.5 + '%' }} />
      </div>
      <Range value={at} max={250} step={5} label="Playhead" onChange={setAt} unit=" ms" />
      <div className="lab-actions">
        <button className="btn small primary" type="button" onClick={() => stamp(at)}>
          Send now
        </button>
        <span className="lab-count">
          readyState = {ready} · {status[ready]}
        </span>
      </div>
    </Lab>
  );
}

const receivers = ['Master', 'Perfect', 'Speed'];
export function DispatchWire() {
  const [source, select] = useState(0),
    [gone, leave] = useState(false);
  const [stamp, set] = useState({ id: 0, ping: true });
  const targets = receivers.filter(
    (_, i) => (!gone || i !== 2) && (stamp.ping ? source === i : source !== i),
  );
  const ready = !!stamp.id;
  function clear(s = 0, g = false) {
    select(s);
    leave(g);
    set({ id: 0, ping: true });
  }
  return (
    <Lab
      title="Who gets the packet?"
      reset={() => clear()}
      result={
        !ready
          ? 'Pick a sender, then ping the server or tap a column.'
          : 'From ' +
            receivers[source] +
            '. ' +
            (stamp.ping ? 'Pong returns to ' : 'Column 7 lights up for ') +
            targets.join(' and ') +
            '. ' +
            targets.length +
            (targets.length === 1 ? ' reply.' : ' replies.')
      }
    >
      <div className="wire-tree">
        <strong>Node · {gone ? 2 : 3} peers</strong>
        <svg
          key={stamp.id}
          viewBox="0 0 300 50"
          width="100%"
          height="50"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {receivers.map((v, i) => {
            if (i === 2 && gone) return null;
            const d =
              'M' +
              (50 + 100 * i) +
              ' 48 V36 Q' +
              (50 + 100 * i) +
              ' 25 ' +
              (50 + 100 * i + (1 - i) * 15) +
              ' 25 H' +
              (150 + (i - 1) * 15) +
              ' Q150 25 150 12 V2';
            return (
              <g key={v}>
                <path d={d} fill="none" stroke="var(--line)" strokeWidth="2" />
                {source === i && <path d={d} pathLength="1" className="wire-source" />}
                {ready && targets.includes(v) && <path d={d} pathLength="1" className="wire-arrival" />}
              </g>
            );
          })}
        </svg>
        <div>
          {receivers.map((v, i) => (
            <button
              type="button"
              key={v}
              aria-pressed={i === source}
              disabled={gone && i === 2}
              onClick={() => clear(i, gone)}
            >
              <Mascot
                face={(['master', 'perfect', 'speed'] as const)[i]}
                size={56}
                mood={ready && targets.includes(v) ? 'bliss' : 'focus'}
              />
              <span>{v}</span>
              <b>
                {gone && i === 2
                  ? 'Offline'
                  : ready && targets.includes(v)
                    ? stamp.ping
                      ? 'Pong'
                      : 'Tap 7'
                    : i === source
                      ? 'Sender'
                      : '–'}
              </b>
            </button>
          ))}
        </div>
      </div>
      <div className="lab-actions">
        <button type="button" className="btn small" onClick={() => set({ id: stamp.id + 1, ping: true })}>
          Ping
        </button>
        <button
          type="button"
          className="btn small primary"
          onClick={() => set({ id: stamp.id + 1, ping: false })}
        >
          Tap column 7
        </button>
        <button type="button" className="btn small" onClick={() => clear(source === 2 ? 0 : source, !gone)}>
          {gone ? 'Reconnect' : 'Disconnect'} Speed
        </button>
      </div>
    </Lab>
  );
}

export function RoundTrips() {
  const [up, out] = useState(20),
    [down, back] = useState(20);
  const [samples, log] = useState([40, 42, 44, 45]);
  const sample = up + down + 5;
  const values = samples.concat(sample).slice(-9);
  const sorted = values.slice().sort((a, b) => a - b);
  const mid = Math.floor(values.length / 2);
  const typical = (sorted[mid] + sorted[values.length - 1 - mid]) / 2;
  const range = sorted.at(-1)! - sorted[0];
  const ceiling = Math.max(100, ...values) * 1.08;
  return (
    <Lab
      title="There and back"
      reset={() => {
        out(20);
        back(20);
        log([40, 42, 44, 45]);
      }}
      result={
        sample +
        ' ms round trip. ' +
        up +
        ' out, 5 at the server and ' +
        down +
        ' back. Median ' +
        typical +
        ' ms. Range ' +
        range +
        ' ms.'
      }
    >
      <div className="wire-durations" aria-label="Round-trip samples including this trip">
        {values.map((v, i) => (
          <div key={i} style={{ height: Math.max(3, (100 * v) / ceiling) + '%' }}>
            <span>{v}</span>
          </div>
        ))}
        <i style={{ bottom: (typical / ceiling) * 100 + '%' }} />
      </div>
      <div className="lab-pair">
        <div className="lab-options">
          <Range label="To server" value={up} onChange={out} max={250} step={5} unit=" ms" />
          <Range label="To client" value={down} onChange={back} max={250} step={5} unit=" ms" />
        </div>
        <div className="lab-options">
          <div className="ar-receipt">
            <span>Sent</span>
            <b>1980 ms</b>
          </div>
          <div className="ar-receipt">
            <span>Reply</span>
            <b>{1980 + sample} ms</b>
          </div>
        </div>
      </div>
      <div className="lab-actions">
        <button
          type="button"
          className="btn small"
          onClick={() => {
            out(245);
            back(250);
          }}
        >
          Spike
        </button>
        <button
          type="button"
          className="btn small"
          onClick={() => {
            out(20);
            back(20);
          }}
        >
          Normal
        </button>
        <button type="button" className="btn small primary" onClick={() => log(values.slice(-8))}>
          Keep sample
        </button>
        <span className="lab-count">The line is the median. Drag to change the last trip.</span>
      </div>
    </Lab>
  );
}

export function PacketWire() {
  const [action, select] = useState(0),
    [extra, claim] = useState(true),
    [spectate, watch] = useState(false);
  const key = ['ArrowLeft', ' ', 'p', 'restart'][action];
  const valid = action < 2;
  const play = !spectate && valid;
  const input = { kind: 'input', key, seq: 8, round: 3 };
  const raw = extra ? { ...input, seat: 1, score: 9000 } : input;
  const piece = play ? (action ? '....TTT...' : '...TTT....') : '....TTT...';
  const y = play && action === 1 ? 4 : 1;
  const rows = Array.from({ length: 5 }, (_, i) =>
    i === y ? piece : i === y - 1 ? piece.replace('TTT', '.T.') : '..........',
  );
  return (
    <Lab
      title="A key or a claim?"
      reset={() => {
        select(0);
        claim(true);
        watch(false);
      }}
      result={
        !valid
          ? 'Rejected by the decoder. This action is outside the allowed set.'
          : spectate
            ? 'Valid command. The room refuses it because this connection only watches.'
            : (extra ? 'Score and seat removed. ' : '') +
              'The room accepts the key. Only the game can decide the new position and points.'
      }
    >
      <Choices options={['Left', 'Drop', 'Pause', 'Restart']} current={action} select={select} />
      <div className="lab-actions">
        <label>
          <input type="checkbox" checked={extra} onChange={() => claim(!extra)} /> Claim a score and seat
        </label>
        <label>
          <input type="checkbox" checked={spectate} onChange={() => watch(!spectate)} /> Spectator
        </label>
      </div>
      <div className="lab-pair">
        <div className="lab-options">
          <span>Browser sends</span>
          <code className="wire-object">{JSON.stringify(raw)}</code>
          <span>Decoder returns</span>
          <code className="wire-object">{JSON.stringify(valid ? input : null)}</code>
        </div>
        <Matrix name="Piece after this request" rows={rows} size={19} />
      </div>
    </Lab>
  );
}
