import { useState } from 'react';
import { Lab } from './Lab';
import { Choices, Range } from './LabWidgets';
import { Mascot, cast } from '../components/Mascot';
import type { Face, Mood } from '../art/avatars';

const examples = ['  Hi,    Lake!  ', '<b>GG</b>', 'Cafe\u0301', '🧊', '\u200b'];
export function ChatRoute() {
  const [channel, visit] = useState(0),
    [dest, address] = useState(0);
  const [index, edit] = useState(1),
    [attempt, post] = useState(false);
  const raw = examples[index],
    body = raw.normalize('NFC').replace(/\s+/gu, ' ').trim();
  const right = channel === dest;
  const valid = /[\p{L}\p{N}\p{S}\p{P}]/u.test(body);
  const places = ['Lobby', 'Room'];
  return (
    <Lab
      title="Where will the post appear?"
      reset={() => {
        visit(0);
        address(0);
        edit(1);
        post(false);
      }}
      result={
        !attempt
          ? 'Change the conversation after writing a draft, then send it. Use the presets to inspect individual strings.'
          : !right
            ? 'Closed. The draft belongs to ' +
              places[dest] +
              ', but the player is now in ' +
              places[channel] +
              '. No delivery.'
            : !valid
              ? 'Rejected. This one is a zero-width space. A visible character is required.'
              : 'Posted to ' +
                places[channel] +
                ' by Master. The server attached the signed name. The browser draws the text literally.'
      }
    >
      <div className="action-line">
        <span>Draft for</span>
        <Choices
          options={['Lobby draft', 'Room draft']}
          current={dest}
          select={(i) => {
            address(i);
            post(false);
          }}
        />
      </div>
      <div className="action-line">
        <span>Now in</span>
        <Choices
          options={['Lobby', 'Room']}
          current={channel}
          select={(i) => {
            visit(i);
            post(false);
          }}
        />
      </div>
      <Choices
        label="Message sample"
        options={['Spaces', 'Markup', 'Accent', 'Ice', 'Invisible']}
        current={index}
        select={(i) => {
          edit(i);
          post(false);
        }}
      />
      <div className="byte-message">
        <span>{index === 4 ? 'U+200B' : JSON.stringify(raw)}</span>
        <span>
          {raw.length} UTF-16 units → {[...body].length} code points after cleaning
        </span>
        <div>
          <Mascot face="master" size={48} />
          <b>{attempt && right && valid ? body : 'No delivery yet'}</b>
        </div>
      </div>
      <div className="lab-actions">
        <button type="button" className="btn small primary" onClick={() => post(true)}>
          Send example
        </button>
      </div>
    </Lab>
  );
}

export function CreditPool() {
  const [credit, set] = useState(6000),
    [spent, posts] = useState(0);
  const [ms, tick] = useState(0),
    [note, tell] = useState('');
  function send() {
    if (credit < 1500) {
      tell('Refused. Keep ' + credit + ' credit. Try again in ' + (1500 - credit) + ' ms.');
      return;
    }
    set(credit - 1500);
    posts(spent + 1);
    tell('Post ' + (spent + 1) + ' accepted for 1,500. ' + (credit - 1500) + ' remain.');
  }
  function refill(dt: number) {
    const fresh = Math.min(6000, credit + dt);
    set(fresh);
    tick(ms + dt);
    tell(
      fresh >= 1500
        ? 'Room for ' + Math.floor(fresh / 1500) + ' right now.'
        : 'Still ' + (1500 - fresh) + ' ms short.',
    );
  }
  return (
    <Lab
      title="Credit by the millisecond"
      result={note || 'Four posts worth of credit. Try sending five without advancing time.'}
      reset={() => {
        set(6000);
        posts(0);
        tick(0);
        tell('');
      }}
    >
      <div className="credit-jars">
        {[0, 1, 2, 3].map((n) => {
          const part = Math.max(0, Math.min(1500, credit - n * 1500));
          return (
            <div key={n}>
              <i style={{ height: (100 * part) / 1500 + '%' }} />
              <b>{part}</b>
            </div>
          );
        })}
      </div>
      <div className="lab-actions">
        <button className="btn small primary" type="button" onClick={send}>
          Post
        </button>
        {[1, 1499, 8000].map((n) => (
          <button key={n} type="button" className="btn small" onClick={() => refill(n)}>
            +{n} ms
          </button>
        ))}
      </div>
      <div className="split-strip">
        <div>
          <span>Clock</span>
          <b>{ms} ms</b>
        </div>
        <div>
          <span>Balance</span>
          <b>{credit}</b>
        </div>
        <div>
          <span>Sent</span>
          <b>{spent}</b>
        </div>
      </div>
    </Lab>
  );
}

const people = ['speed', 'wide', 'master'] as const;
export function WhoSees() {
  const [a, blockA] = useState(false),
    [b, blockB] = useState(false);
  const [view, look] = useState(0),
    [muted, hush] = useState(false),
    [report, review] = useState(false);
  const [note, tell] = useState('');
  const separate = a || b;
  const visible = (i: number) => i === view || i === 2 || view === 2 || !separate;
  const author = cast[people[view]].name;
  return (
    <Lab
      title="Look from a different seat"
      reset={() => {
        blockA(false);
        blockB(false);
        look(0);
        hush(false);
        review(false);
        tell('');
      }}
      result={
        note ||
        author +
          ' sees ' +
          people.filter((_, i) => visible(i)).length +
          ' posts. ' +
          (separate ? 'One or both blocks still stand.' : 'No blocks.') +
          (muted ? ' Speed can read but cannot send.' : '')
      }
    >
      <Choices
        label="Read as"
        options={['Speed', '4-Wide', 'Host']}
        current={view}
        select={(i) => {
          look(i);
          tell('');
        }}
      />
      <div className="reading-list">
        {people.map((face, i) => (
          <div key={face} data-missing={!visible(i)}>
            <Mascot face={face} size={38} mood={i === 0 && muted ? 'stun' : 'idle'} />
            <span>{i === 2 ? 'Host' : i ? '4-Wide' : 'Speed'}</span>
            <b>{visible(i) ? ['Race you!', 'Bring it', 'Ready?'][i] : 'Filtered'}</b>
          </div>
        ))}
      </div>
      <div className="lab-actions">
        <button
          className="btn small"
          type="button"
          aria-pressed={a}
          onClick={() => {
            blockA(!a);
            tell('');
          }}
        >
          Speed blocks Wide
        </button>
        <button
          className="btn small"
          type="button"
          aria-pressed={b}
          onClick={() => {
            blockB(!b);
            tell('');
          }}
        >
          Wide blocks Speed
        </button>
      </div>
      <div className="lab-actions">
        <button
          type="button"
          className="btn small"
          disabled={view === 0 || !visible(0) || report || muted}
          onClick={() => {
            review(true);
            tell('A copy is saved for the host. Change seats to review it.');
          }}
        >
          Report Speed
        </button>
        <button
          type="button"
          className="btn small"
          disabled={!report && !muted}
          onClick={() => {
            if (view !== 2) {
              tell('Only the host can review reports or restore chat.');
              return;
            }
            hush(!muted);
            review(false);
            tell('');
          }}
        >
          {muted ? 'Unmute' : 'Mute'}
        </button>
      </div>
    </Lab>
  );
}

const clips: [Face, Mood, string, string][] = [
  ['master', 'win', 'nice', 'Nice spin!'],
  ['perfect', 'bliss', 'empty', 'Spotless!'],
  ['speed', 'smug', 'fast', 'Too fast'],
  ['counter', 'stun', 'close', 'So close'],
  ['wide', 'win', 'chain', 'Keep going!'],
  ['adaptive', 'focus', 'again', 'Again?'],
  ['stacker', 'bliss', 'gg', 'Good game'],
];
export function ReactionDesk() {
  const [last, move] = useState(0),
    [pace, change] = useState(3.4),
    [win, rank] = useState(false),
    [still, reduce] = useState(false);
  const [choice, pick] = useState(-1);
  const hint = last === 1 ? 4 : last === 2 ? 0 : last === 3 ? 1 : pace >= 3 ? 2 : win ? 6 : 3;
  const [face, mood, id, caption] = clips[choice >= 0 ? choice : hint];
  return (
    <Lab
      title="A reply you can change"
      reset={() => {
        pick(-1);
        move(0);
        change(3.4);
        rank(false);
        reduce(false);
      }}
      result={
        'Suggestion · ' +
        clips[hint][3] +
        '. ' +
        (choice >= 0 ? 'Your selection · ' + caption + '.' : 'Tap a face to choose a reply.') +
        ' Only the tag and ID travel. No post leaves this lesson.'
      }
    >
      <Choices
        label="Final move"
        options={['Quiet', 'Combo 5', 'Spin', 'Perfect']}
        current={last}
        select={(n) => {
          move(n);
          pick(-1);
        }}
      />
      <Range
        value={pace}
        onChange={(n) => {
          change(n);
          pick(-1);
        }}
        label="Speed"
        min={0.5}
        max={5}
        step={0.1}
        unit=" PPS"
      />
      <div className="lab-actions">
        <label>
          <input
            type="checkbox"
            checked={win}
            onChange={() => {
              rank(!win);
              pick(-1);
            }}
          />{' '}
          Won
        </label>
        <label>
          <input type="checkbox" checked={still} onChange={() => reduce(!still)} /> Reduce motion
        </label>
      </div>
      <div className="sticker-strip">
        {clips.map(([f, m, , label], i) => (
          <button
            type="button"
            title={label}
            aria-label={label}
            key={f}
            data-tip={i === hint}
            aria-pressed={i === choice}
            onClick={() => pick(i)}
          >
            <Mascot face={f} size={60} mood={m} still={still} />
          </button>
        ))}
      </div>
      <div className="reaction-view">
        <Mascot key={id} face={face} mood={mood} still={still} size={96} />
        <div>
          <b>{caption}</b>
          <span>{JSON.stringify({ type: 'sticker', id })}</span>
        </div>
      </div>
    </Lab>
  );
}

export function ReceiptLab() {
  const [seen, save] = useState<string[]>([]),
    [reply, deliver] = useState('');
  const [lost, miss] = useState(true),
    [filter, turn] = useState(true);
  const [note, tell] = useState('');
  function submit(key: string) {
    const existing = filter ? seen.indexOf(key) : -1;
    if (existing < 0 && seen.length >= 4) {
      tell('No credit left. Reset to start another burst.');
      return;
    }
    const id = existing < 0 ? seen.length + 1 : existing + 1;
    if (existing < 0) save([...seen, key]);
    if (lost) {
      miss(false);
      deliver('');
      tell('The post arrived. Its reply did not. Try the same key or send a new one.');
      return;
    }
    deliver('#' + id);
    tell(
      existing < 0
        ? 'Fresh post #' + id + '. One credit spent.'
        : 'Saved answer #' + id + '. No extra message, no extra charge.',
    );
  }
  return (
    <Lab
      title="Did the server get it?"
      reset={() => {
        save([]);
        deliver('');
        miss(true);
        turn(true);
        tell('');
      }}
      result={note || 'The next reply will disappear. Choose Send A, then try it again.'}
    >
      <div className="lab-actions">
        <label>
          <input type="checkbox" checked={filter} onChange={() => turn(!filter)} /> Remember receipts
        </label>
        <label>
          <input type="checkbox" checked={lost} onChange={() => miss(!lost)} /> Lose next reply
        </label>
      </div>
      <div className="lab-actions">
        <button className="btn small primary" type="button" onClick={() => submit('A')}>
          {seen.includes('A') ? 'Retry A' : 'Send A'}
        </button>
        <button className="btn small" type="button" onClick={() => submit('B')}>
          {seen.includes('B') ? 'Retry B' : 'Send B'}
        </button>
      </div>
      <div className="post-receipts">
        {seen.length ? (
          seen.map((key, i) => (
            <div key={i}>
              <Mascot face="stacker" mood="bliss" size={54} />
              <b>
                #{i + 1} · {key}
              </b>
            </div>
          ))
        ) : (
          <span>No posts yet</span>
        )}
      </div>
      <div className="split-strip">
        <div>
          <span>Posts</span>
          <b>{seen.length}</b>
        </div>
        <div>
          <span>Credit</span>
          <b>{4 - seen.length}</b>
        </div>
        <div>
          <span>Reply</span>
          <b>{reply || '—'}</b>
        </div>
      </div>
    </Lab>
  );
}
