import { useState } from 'react';
import { Lab, Matrix } from './Lab';
import { Range, Choices, Steps } from './LabWidgets';
import { Mascot } from '../components/Mascot';

const empty = '..........';
const garbage = (gap: number) => '#'.repeat(gap) + '.' + '#'.repeat(9 - gap);

export function Power() {
  const [move, pick] = useState(1),
    [previous, set] = useState(3),
    [links, extend] = useState(4);
  const bonus = move === 4;
  const continuing = move > 0 && !bonus && previous > 0;
  const charge = !continuing && previous >= 4 ? previous : 0;
  const base = [0, 4, 4, 1, 10][move] + Number(continuing);
  const extra = bonus
    ? 0
    : base
      ? Math.floor((base * links) / 4)
      : links >= 15
        ? 3
        : links >= 5
          ? 2
          : links
            ? 1
            : 0;
  const total = base + extra + charge;
  return (
    <Lab
      title="Where did the attack come from?"
      reset={() => {
        pick(0);
        set(0);
        extend(0);
      }}
      result={
        total +
        ' outgoing. ' +
        (bonus ? 'Ten replaces the base and combo. ' : move === 0 ? 'A plain single starts at zero. ' : '') +
        (continuing
          ? 'The new B2B length is ' + (previous + 1) + '. It earned one extra base row.'
          : charge
            ? 'The old streak paid out once.'
            : 'No stored charge was released.')
      }
    >
      <Choices
        options={['Single', 'Four', 'T double', 'Mini single', 'Perfect']}
        current={move}
        select={pick}
      />
      <div className="lab-pair">
        <div className="lab-options">
          <Range label="Old B2B" max={12} value={previous} onChange={set} />
          <Range label="Old combo" max={16} value={links} onChange={extend} />
          <div className="ar-receipt">
            <span>Base</span>
            <b>{base}</b>
          </div>
          <div className="ar-receipt">
            <span>Combo</span>
            <b>{extra}</b>
          </div>
          <div className="ar-receipt">
            <span>Charge</span>
            <b>{charge}</b>
          </div>
        </div>
        <div className="attack-roll">
          <b>{total}</b>
          <div className="attack-tiles" role="group" aria-label="One tile per outgoing row">
            {Array.from({ length: total }, (_, i) => (
              <span
                key={i}
                style={{ background: i < base ? '#8396ef' : i < base + extra ? '#4bb89e' : '#e2a758' }}
              />
            ))}
          </div>
          <span className="lab-count">Rows to send</span>
        </div>
      </div>
    </Lab>
  );
}

export function Packets() {
  const [power, pay] = useState(2),
    [ms, advance] = useState(900),
    [cap, limit] = useState(6);
  let raised = 0;
  const items = [2, 2, 2, 8, 8, 8, 8].map((col, i) => {
    const at = col === 2 ? 750 : 1200;
    const state = i < power ? 'Cancelled' : at > ms ? 'In flight' : raised >= cap ? 'Waiting' : 'Raised';
    if (state === 'Raised') raised++;
    return { col, at, state };
  });
  const remaining = items.filter((i) => i.state === 'Waiting' || i.state === 'In flight');
  const gaps = items.filter((i) => i.state === 'Raised').map((i) => i.col);
  return (
    <Lab
      title="Take just part of a packet"
      reset={() => {
        pay(0);
        advance(0);
        limit(6);
      }}
      result={
        Math.min(power, 7) +
        ' cancelled. ' +
        raised +
        ' raised' +
        (raised ? ' with gaps ' + gaps.join(', ') : '') +
        '. ' +
        remaining.length +
        ' still queued. ' +
        Math.max(0, power - 7) +
        ' left to send.'
      }
    >
      <div className="lab-pair">
        <div className="packet-view">
          {items.map(({ col, at, state }, i) => (
            <div key={i} className={state === 'Cancelled' ? 'spent' : state === 'Raised' ? 'lifted' : ''}>
              <Matrix rows={[garbage(col)]} size={10} name={'Gap ' + col + ' due ' + at + ' ms'} />
              <span>{state}</span>
            </div>
          ))}
        </div>
        <div className="lab-options">
          <Range label="Power" max={10} value={power} onChange={pay} />
          <Range label="Time" max={1500} step={50} unit=" ms" value={ms} onChange={advance} />
          <Range label="Cap" max={7} value={cap} onChange={limit} />
          <span className="lab-count">
            Gap 2 at 750 ms
            <br />
            Gap 8 at 1200 ms
          </span>
        </div>
      </div>
      <span className="lab-count">Each change replays the original seven-row queue.</span>
    </Lab>
  );
}

const lockNames = ['Quiet', 'Single', 'Four', 'Perfect'];
export function Settle() {
  const [tape, act] = useState<number[]>([]);
  const [amount, set] = useState(8);
  let due = amount,
    risen = 0,
    sent = 0,
    paid = 0,
    rose = 0;
  const queue = deliver(amount),
    gaps: string[] = [];
  for (const m of tape) {
    const power = [0, 0, 4, 10][m];
    paid = Math.min(power, due);
    due -= paid;
    queue.splice(0, paid);
    sent += power - paid;
    rose = m === 0 ? Math.min(due, 6) : 0;
    risen += rose;
    gaps.push(...queue.splice(0, rose).map(garbage));
    due -= rose;
  }
  return (
    <Lab
      title="It's your lock"
      reset={() => {
        set(8);
        act([]);
      }}
      result={
        tape.length
          ? lockNames[tape.at(-1)!] +
            ' · ' +
            paid +
            ' cancelled, ' +
            rose +
            ' rose. ' +
            (due ? 'You still owe ' + due + '.' : 'The queue is empty.')
          : 'All ' + amount + ' rows are due. Try a single before the first quiet piece.'
      }
    >
      <Range
        label="Initial debt"
        max={10}
        min={1}
        value={amount}
        onChange={(n) => {
          set(n);
          act([]);
        }}
      />
      <div className="lab-pair">
        <Matrix
          name="Number of garbage rows installed"
          rows={[...Array<string>(10 - risen).fill(empty), ...gaps]}
          size={18}
        />
        <div className="lab-options">
          <div className="ar-receipt">
            <span>Pending</span>
            <b>{due}</b>
          </div>
          <div className="ar-receipt">
            <span>Sent</span>
            <b>{sent}</b>
          </div>
          <div className="ar-receipt">
            <span>Taken</span>
            <b>{risen}</b>
          </div>
          <div className="lab-actions">
            {lockNames.map((name, i) => (
              <button type="button" className="btn small" key={i} onClick={() => act([...tape, i])}>
                {name}
              </button>
            ))}
            <button
              type="button"
              className="btn small"
              disabled={!tape.length}
              onClick={() => act(tape.slice(0, -1))}
            >
              Undo
            </button>
          </div>
        </div>
      </div>
      <span className="lab-count">
        Only attacks are shown. Each sample uses a fresh streak. The picture tracks rows that entered.
      </span>
    </Lab>
  );
}

function deliver(n: number) {
  return Array.from({ length: n }, (_, i) => (i < 5 ? 2 : 8));
}
function exchange(index: number, reverse: boolean, staged: boolean) {
  const power = [4, 6],
    queued: number[][] = [[], []],
    paid = [0, 0],
    sent = [0, 0];
  const sequence = reverse ? [1, 0] : [0, 1];
  for (const who of sequence.slice(0, index)) {
    paid[who] = Math.min(queued[who].length, power[who]);
    queued[who] = queued[who].slice(paid[who]);
    sent[who] = power[who] - paid[who];
    if (!staged) queued[1 - who].push(...deliver(sent[who]));
  }
  if (staged && index >= 3) for (const who of sequence) queued[1 - who].push(...deliver(sent[who]));
  return { queued, paid, sent };
}

export function Crossfire() {
  const [reverse, flip] = useState(false),
    [staged, split] = useState(false),
    [at, seek] = useState(2);
  const maximum = staged ? 3 : 2;
  const { queued, paid, sent } = exchange(at, reverse, staged);
  const order = reverse ? ['Counter', 'Master'] : ['Master', 'Counter'];
  const hint =
    at === 0
      ? 'Both players start with empty queues.'
      : at === 1
        ? order[0] +
          (staged
            ? ' has decided. Both queues are still empty.'
            : ' has delivered. The next player can already cancel these rows.')
        : staged
          ? at === 2
            ? 'Both decisions are ready. Deliver now.'
            : 'Six rows for Master, four for Counter. Reverse the roles. The same rows arrive.'
          : reverse
            ? 'Master paid for four rows out of the first five. Two different gaps survived.'
            : 'Counter paid for four and sent two. Both gaps are in column 2.';
  return (
    <Lab
      title="Make an unfair loop fail in public"
      reset={() => {
        flip(false);
        split(false);
        seek(0);
      }}
      result={hint}
    >
      <Choices
        options={['One pass', 'Two passes']}
        current={Number(staged)}
        select={(n) => {
          split(!!n);
          seek(n ? 3 : 2);
        }}
      />
      <div className="lab-actions">
        <button className="btn small" onClick={() => flip(!reverse)}>
          Reverse order
        </button>
        <span className="lab-count">
          {order[0]} → {order[1]}
        </span>
      </div>
      <div className="lab-pair">
        {(['master', 'counter'] as const).map((face, i) => (
          <div key={face} className="battle-queue">
            <Mascot
              face={face}
              mood={paid[i] ? 'smug' : queued[i].length ? 'stun' : 'focus'}
              size={63}
              facing={i ? -1 : 1}
            />
            <b>
              {i ? 'Counter' : 'Master'} · {i ? 6 : 4} power
            </b>
            <Matrix
              name={'Gaps ' + queued[i].join(', ')}
              rows={[...Array<string>(6 - queued[i].length).fill(empty), ...queued[i].map(garbage)]}
              size={18}
            />
            <div className="ar-receipt">
              <span>Cancelled</span>
              <b>{paid[i]}</b>
            </div>
            <div className="ar-receipt">
              <span>{staged && at < 3 ? 'To send' : 'Sent'}</span>
              <b>{sent[i]}</b>
            </div>
            <div className="ar-receipt">
              <span>Incoming</span>
              <b>{queued[i].length}</b>
            </div>
          </div>
        ))}
      </div>
      <Steps
        at={at}
        max={maximum}
        seek={seek}
        label={at < 2 ? order[at] : at === maximum ? 'Done' : 'Deliver'}
      />
    </Lab>
  );
}
