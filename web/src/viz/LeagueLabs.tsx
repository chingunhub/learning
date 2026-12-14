import { useEffect, useState, useRef } from 'react';
import { Lab } from './Lab';
import { Choices, Range } from './LabWidgets';
import { Mascot, cast } from '../components/Mascot';

const curve = { name: 'ECDSA', namedCurve: 'P-256' },
  method = { name: 'ECDSA', hash: 'SHA-256' };
const wire = (name: string, n: string) =>
  new TextEncoder().encode(JSON.stringify(['Blockfall league 1', name, n]));
const names = ['Lake', 'lake'],
  challenges = ['ice', 'Ice'];
type Example = { key: CryptoKey; bytes: ArrayBuffer; who: number; stamp: number };

export function ByteSignature() {
  const [who, choose] = useState(0),
    [stamp, change] = useState(0);
  const [example, save] = useState<Example | null>(null);
  const [verdict, tell] = useState(
    'Sign this request. Change just the case of one letter and see if the signature survives.',
  );
  const [working, start] = useState(false);
  const id = useRef(0);
  useEffect(
    () => () => {
      id.current++;
    },
    [],
  );
  async function make() {
    const tag = ++id.current;
    start(true);
    try {
      const pair = await crypto.subtle.generateKey(curve, false, ['sign', 'verify']);
      const bytes = await crypto.subtle.sign(method, pair.privateKey, wire(names[who], challenges[stamp]));
      if (tag === id.current) save({ key: pair.publicKey, bytes, who, stamp });
    } catch {
      if (tag === id.current)
        tell(
          'Could not generate the example. Open the course through its local address in a browser with Web Crypto.',
        );
    } finally {
      if (tag === id.current) start(false);
    }
  }
  useEffect(() => {
    if (!example) return;
    let active = true;
    crypto.subtle
      .verify(method, example.key, example.bytes, wire(names[who], challenges[stamp]))
      .then((ok) => {
        if (active)
          tell(
            ok
              ? 'Verified. The bytes of both fields match the signed request.'
              : 'Rejected. You changed the ' +
                  (who !== example.who && stamp !== example.stamp
                    ? 'name and the challenge'
                    : who !== example.who
                      ? 'name'
                      : 'challenge') +
                  '. Restore the original bytes to verify it again.',
          );
      })
      .catch(() => {
        if (active) tell('Verification failed. Try signing again.');
      });
    return () => {
      active = false;
    };
  }, [example, who, stamp]);
  return (
    <Lab
      title="Change one byte"
      result={verdict}
      reset={() => {
        id.current++;
        start(false);
        save(null);
        choose(0);
        change(0);
        tell('Sign this request and try changing a letter.');
      }}
    >
      <div className="lab-actions">
        <Choices label="Handle" options={names} current={who} select={choose} />
        <Choices label="Challenge" options={challenges} current={stamp} select={change} />
        <button className="btn primary small" type="button" onClick={make} disabled={working}>
          {working ? 'Signing…' : example ? 'Sign again' : 'Sign'}
        </button>
      </div>
      <div className="practice-bytes">
        <span>Handle and challenge · UTF-8</span>
        <div>
          {[...names[who], ...challenges[stamp]].map((c, i) => {
            const changed = example && c !== (names[example.who] + challenges[example.stamp])[i];
            return (
              <div key={i} data-different={!!changed}>
                <b>{c}</b>
                <span>{c.charCodeAt(0)}</span>
              </div>
            );
          })}
        </div>
        <span>
          Signature · {example ? names[example.who] + ' / ' + challenges[example.stamp] : 'waiting for a key'}
        </span>
        <svg viewBox="0 0 448 38" role="img" aria-label="Each bar represents one byte of the signature.">
          {Array.from({ length: 64 }, (_, i) => {
            const n = example ? new Uint8Array(example.bytes)[i] : 0;
            return (
              <rect
                key={i}
                x={7 * i}
                y={32 - n / 9}
                width="5"
                height={3 + n / 9}
                rx="1.5"
                fill={example ? 'hsl(' + (225 - n * 0.25) + ' 70% 73%)' : '#535f7b'}
              />
            );
          })}
        </svg>
      </div>
    </Lab>
  );
}

export function DoubleClaim() {
  const [order, finish] = useState<number[]>([]);
  const [guard, mode] = useState(0);
  const [note, explain] = useState('');
  const owner = order.length ? order[guard ? 0 : order.length - 1] : -1;
  const result =
    owner === -1
      ? 'Both requests saw an empty league. You decide which promise resolves first.'
      : order.length === 1
        ? 'Key ' + (owner ? 'B' : 'A') + ' just registered Lake. Will the other request be allowed to write?'
        : guard
          ? 'The first key keeps the name. The slower request checked after awaiting and found a different owner.'
          : 'The second write replaced the first key. Two people were told they registered the same name.';
  return (
    <Lab
      title="One name, two promises"
      reset={() => {
        finish([]);
        mode(0);
        explain('');
      }}
      result={note || result}
    >
      <Choices
        label="Name check"
        options={['Before await', 'Check again after']}
        select={(i) => {
          mode(i);
          explain('');
        }}
        current={guard}
      />
      <div className="wire-line duo">
        {(['master', 'perfect'] as const).map((face, i) => (
          <button
            key={face}
            type="button"
            aria-pressed={i === owner}
            disabled={order.includes(i)}
            onClick={() => {
              finish([...order, i]);
              explain('');
            }}
          >
            <span>Lake · Key {i ? 'B' : 'A'}</span>
            <Mascot
              face={face}
              mood={owner === i ? 'bliss' : order.includes(i) ? 'stun' : 'focus'}
              size={64}
            />
            <b>
              {order.includes(i)
                ? guard && i !== owner
                  ? 'Rejected'
                  : 'Accepted'
                : 'Resolve ' + (i ? 'B' : 'A')}
            </b>
          </button>
        ))}
      </div>
      <div className="lab-actions">
        <span className="lab-count">Owner · {owner === -1 ? 'None' : owner ? 'B' : 'A'}</span>
        <button
          type="button"
          className="btn small"
          disabled={!order.length}
          onClick={() => {
            finish([]);
            explain('Start again with an empty table.');
          }}
        >
          Run again
        </button>
      </div>
    </Lab>
  );
}

const chance = (diff: number) => 1 / (1 + 10 ** (diff / 400));
const transfer = (amount: number) => Math.sign(amount) * Math.round(Math.abs(amount)) || 0;
const signed = (n: number) => (n > 0 ? '+' + n : String(n));
export function EloShift() {
  const [diff, gap] = useState(400),
    [outcome, set] = useState(1);
  const p = chance(diff),
    score = outcome * 0.5,
    k = transfer(32 * (score - p));
  const left = 1200 - diff / 2,
    right = 1200 + diff / 2;
  const x = (n: number) => 243 + n * 0.33,
    y = (n: number) => 163 - 134 * n;
  const curveLine = Array.from({ length: 121 }, (_, i) => {
    const n = -600 + i * 10;
    return (i ? 'L' : 'M') + x(n) + ' ' + y(chance(n));
  }).join(' ');
  return (
    <Lab
      title="Which draw earns points?"
      reset={() => {
        gap(400);
        set(1);
      }}
      result={
        'A expected ' +
        p.toFixed(3) +
        ' and scored ' +
        score +
        '. Transfer ' +
        signed(k) +
        ' to A and ' +
        signed(-k) +
        ' to B. The total stays ' +
        (left + right) +
        '.'
      }
    >
      <div className="lab-actions elo-hands">
        <Mascot face="master" mood={k > 0 ? 'win' : k < 0 ? 'stun' : 'idle'} size={52} />
        <Choices options={['A loses', 'Draw', 'A wins']} current={outcome} select={set} />
        <Mascot face="perfect" mood={k < 0 ? 'win' : k > 0 ? 'stun' : 'idle'} size={52} />
      </div>
      <Range
        value={diff}
        min={-600}
        max={600}
        step={20}
        onChange={gap}
        label="B minus A"
        readout={signed(diff)}
      />
      <svg
        viewBox="0 0 490 205"
        className="motion-panel"
        role="img"
        aria-label="A’s expected score falls as the opponent gets stronger. The vertical gap to the actual score drives the rating change."
      >
        <rect width="490" height="205" rx="12" fill="#11213a" />
        {[0, 0.5, 1].map((n) => (
          <g key={n}>
            <path d={'M45 ' + y(n) + ' h397'} stroke="#42516d" />
            <text x={34} y={y(n) + 5} fill="#bfceeb" textAnchor="end" fontSize="14">
              {n}
            </text>
          </g>
        ))}
        {[-600, 0, 600].map((n) => (
          <text key={n} x={x(n)} y="191" fill="#c2d3f4" fontSize="15" textAnchor="middle">
            {signed(n)}
          </text>
        ))}
        <path d={curveLine} fill="none" stroke="#73e9d4" strokeWidth="3.5" />
        <path
          d={'M' + x(diff) + ' ' + y(p) + ' V' + y(score)}
          stroke="#ffcb79"
          strokeWidth="4"
          strokeDasharray="4 3"
        />
        <circle cx={x(diff)} cy={y(p)} r={7} fill="#7df2d9" stroke="#133452" strokeWidth={2} />
        <circle cx={x(diff)} cy={y(score)} r={5} fill="#ffd484" />
        <text x="54" y="15" fontSize="13" fill="#83f0d9">
          Expected
        </text>
        <text x="370" y="15" fontSize="13" fill="#ffd484">
          Actual
        </text>
      </svg>
      <div className="split-strip">
        <div>
          <span>Player A</span>
          <b>
            {left} → {left + k}
          </b>
        </div>
        <div>
          <span>Player B</span>
          <b>
            {right} → {right - k}
          </b>
        </div>
      </div>
      <div className="lab-actions">
        <button
          className="btn small"
          type="button"
          onClick={() => {
            gap(-diff);
            set(2 - outcome);
          }}
        >
          Swap sides
        </button>
      </div>
    </Lab>
  );
}

const rivals = ['master', 'wide'] as const;
export function DuelOffer() {
  const [inbox, keep] = useState([false, false]),
    [time, wait] = useState(0);
  const [agreed, settle] = useState(-1),
    [note, tell] = useState('');
  const [receiver, choose] = useState(0);
  function respond(i: number, accept: boolean) {
    if (receiver) {
      tell('Ignored. Only Perfect can answer an invite to Perfect.');
      return;
    }
    if (accept) {
      settle(i);
      keep([false, false]);
      tell(cast[rivals[i]].name + ' and Perfect now share a private lobby. Other invitations were cleared.');
    } else {
      keep(inbox.map((b, j) => (i === j ? false : b)));
      tell('Declined. The other invitation, if any, still works.');
    }
  }
  return (
    <Lab
      title="One seat, two invitations"
      reset={() => {
        keep([false, false]);
        wait(0);
        settle(-1);
        tell('');
        choose(0);
      }}
      result={note || 'Send two invitations to Perfect. Decide which one to answer.'}
    >
      <div className="lab-actions">
        <Mascot face="perfect" size={60} mood={agreed >= 0 ? 'bliss' : 'idle'} />
        <Choices options={['As Perfect', 'As a stranger']} current={receiver} select={choose} />
      </div>
      <div className="film-ledgers">
        {rivals.map((face, i) => (
          <div className="duel-offer" key={i}>
            <Mascot face={face} size={50} mood={i === agreed ? 'win' : 'idle'} />
            <b>{cast[face].name}</b>
            {inbox[i] ? (
              <>
                <span>{20 - time} s left</span>
                <div className="lab-actions">
                  <button className="btn small" type="button" onClick={() => respond(i, true)}>
                    Accept
                  </button>
                  <button className="btn small" type="button" onClick={() => respond(i, false)}>
                    Decline
                  </button>
                </div>
              </>
            ) : (
              <button
                className="btn small"
                type="button"
                disabled={agreed >= 0 || time > 0}
                onClick={() => {
                  keep(inbox.map((b, j) => i === j || b));
                  tell('Invite offered. The lobby still has two open seats.');
                }}
              >
                {agreed === i ? 'In room' : 'Invite'}
              </button>
            )}
          </div>
        ))}
      </div>
      <div className="lab-actions">
        <button
          type="button"
          className="btn small"
          disabled={!inbox.some(Boolean)}
          onClick={() => {
            wait(time + 10);
            tell(
              time === 0
                ? 'Ten seconds left. Who gets to accept?'
                : 'Both deadlines have passed. No room was created.',
            );
            if (time === 10) keep([false, false]);
          }}
        >
          +10 seconds
        </button>
      </div>
    </Lab>
  );
}

const searchers = ['counter', 'perfect', 'master', 'adaptive'] as const;
const league = [1000, 1275, 1290, 1180];
const arrival = [0, 1000, 1100, 1800];
const rangeAt = (ms: number) => (ms >= 9000 ? Infinity : 50 + Math.floor(ms / 1500) * 50);
export function SearchBand() {
  const [now, seek] = useState(4500),
    [ignored, hide] = useState(false);
  const range = arrival.map((t) => rangeAt(now - t));
  const label = (i: number) => cast[searchers[i]].name;
  const can = (i: number, j: number) =>
    !(ignored && i + j === 3 && (i === 0 || j === 0)) &&
    Math.abs(league[i] - league[j]) <= Math.min(range[i], range[j]);
  const ids = [0, 1, 2, 3];
  const partners = ids.map(
    (i) =>
      ids
        .filter((j) => i !== j && can(i, j))
        .sort((a, b) => Math.abs(league[i] - league[a]) - Math.abs(league[i] - league[b]))[0],
  );
  const left = partners.findIndex((n) => n !== undefined),
    right = left < 0 ? -1 : partners[left];
  const x = (n: number) => Math.max(3, Math.min(97, ((n - 730) / 850) * 100));
  return (
    <Lab
      title="Wait for a better match?"
      reset={() => {
        seek(4500);
        hide(false);
      }}
      result={
        left < 0
          ? 'Nobody fits both ranges. Keep the line and check again later.'
          : label(left) +
            ' chooses ' +
            label(right) +
            ' at a gap of ' +
            Math.abs(league[left] - league[right]) +
            '. ' +
            (left === 0
              ? 'The oldest player can now play.'
              : 'The oldest player still needs a willing opponent.')
      }
    >
      <Range label="Queue clock" value={now} min={1800} max={11000} step={100} unit=" ms" onChange={seek} />
      <div className="band-list">
        {searchers.map((face, i) => (
          <div key={face} data-chosen={i === left || i === right}>
            <span>
              {i + 1}. {label(i)}
            </span>
            <div>
              <i
                style={{ left: x(league[i] - range[i]) + '%', right: 100 - x(league[i] + range[i]) + '%' }}
              />
              <b style={{ left: x(league[i]) + '%' }}>{league[i]}</b>
            </div>
            <span>{range[i] === Infinity ? 'Any' : '±' + range[i]}</span>
          </div>
        ))}
      </div>
      <div className="lab-actions">
        <button className="btn small" type="button" onClick={() => seek(6300)}>
          Jump to 6.3 s
        </button>
        <button className="btn small" type="button" aria-pressed={ignored} onClick={() => hide(!ignored)}>
          Exclude 1 + 4
        </button>
      </div>
    </Lab>
  );
}
