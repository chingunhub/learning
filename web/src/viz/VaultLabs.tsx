import { useState, type CSSProperties } from 'react';
import { Lab } from './Lab';
import { Choices, Range, Steps } from './LabWidgets';

const tiles: Record<string, string> = {
  '#': 'wall',
  '@': 'runner',
  '~': 'echo',
  '*': 'both runners',
  '$': 'crate',
  'a': 'plate',
  'A': 'shut door',
  '+': 'open door',
  'E': 'exit',
  '.': 'floor',
};
export function VaultMap({
  rows,
  mark = [],
  press,
  open = false,
  hot = [],
  numbers = false,
}: {
  rows: string[];
  mark?: number[];
  press?: (cell: number) => void;
  open?: boolean;
  hot?: number[];
  numbers?: boolean;
}) {
  const w = rows[0].length;
  return (
    <div
      className="vault-map"
      style={{ '--n': w } as CSSProperties}
      role={press ? 'group' : 'img'}
      aria-label={press ? 'Explore the tiles' : rows.join(' / ')}
    >
      {[...rows.join('')].map((ch, i) => {
        const tile = ch === 'A' && open ? '+' : ch;
        const name = tiles[tile] ?? tile;
        const props = {
          className: 'vault-tile' + (mark.includes(i) ? ' focus' : '') + (hot.includes(i) ? ' wired' : ''),
          'data-cell': tile,
        };
        const ink = (
          <>
            {'#.@~*+'.includes(tile) ? null : tile === '$' ? '×' : tile}
            {numbers && <small>{i}</small>}
          </>
        );
        return press ? (
          <button
            key={i}
            type="button"
            {...props}
            aria-label={'Cell ' + i + ' · ' + name}
            aria-pressed={mark.includes(i)}
            onClick={() => press(i)}
          >
            {ink}
          </button>
        ) : (
          <div key={i} {...props}>
            {ink}
          </div>
        );
      })}
    </div>
  );
}
const receiving = ['#########', '#@.$a#..#', '#....A.E#', '#########'];
export function Address() {
  const [id, set] = useState(12);
  const [layer, view] = useState(0);
  const code = receiving.join('')[id];
  const result =
    code === '$' || code === '@'
      ? 'Keep the ' + tiles[code] + ' at ' + id + ' and store a floor tile at this address.'
      : 'Store “' + code + '” at this address. It stays when the runner moves.';
  return (
    <Lab
      title="Peel off the moving objects"
      reset={() => {
        set(12);
        view(0);
      }}
      result={`(${id % 9}, ${Math.floor(id / 9)}) → ${Math.floor(id / 9)} × 9 + ${id % 9} = ${id}. ${result}`}
    >
      <Choices options={['Blueprint', 'Terrain', 'Actors & crates']} current={layer} select={view} />
      <VaultMap
        rows={receiving.map((line) =>
          layer === 0 ? line : layer === 1 ? line.replace(/[$@]/g, '.') : line.replace(/[^$@]/g, '.'),
        )}
        press={set}
        mark={[id]}
      />
      <Range label="Cell" value={id} onChange={set} max={35} />
    </Lab>
  );
}
export function Boundary() {
  const [pos, set] = useState(3),
    [dir, turn] = useState(1);
  const x = pos % 4,
    y = Math.floor(pos / 4);
  const nextX = x + [-1, 1, 0, 0][dir],
    nextY = y + [0, 0, -1, 1][dir];
  const next = nextY * 4 + nextX;
  const legal = nextX >= 0 && nextX < 4 && nextY >= 0 && nextY < 3;
  const reached = legal ? next : pos;
  const art = (target: number) =>
    ['....', '....', '....'].map((line, r) =>
      [...line].map((_, c) => (r * 4 + c === target ? '@' : '.')).join(''),
    );
  return (
    <Lab
      title="Catch a row wrap"
      reset={() => {
        set(3);
        turn(1);
      }}
      result={`(${x}, ${y}) → (${nextX}, ${nextY}). ${legal ? 'In bounds. Land on cell ' + next + '.' : 'Outside this ' + (nextX === x ? 'column' : 'row') + '. Keep cell ' + pos + (next >= 0 && next < 12 ? ' even though ' + next + ' exists.' : '.')}`}
    >
      <Choices options={['Left', 'Right', 'Up', 'Down']} current={dir} select={turn} />
      <div className="row-lab">
        <div>
          <VaultMap rows={art(pos)} press={set} mark={[next]} numbers />
          <span>Start · try {next}</span>
        </div>
        <div>
          <VaultMap rows={art(reached)} mark={[reached]} numbers />
          <span>Allowed · {reached}</span>
        </div>
      </div>
    </Lab>
  );
}
export function Proposal() {
  const [mode, set] = useState(0),
    [step, seek] = useState(0);
  const near = ['.', '#', '$', '~'][mode];
  const from = '.@$' + near + 'E';
  const ok = mode === 0;
  const final = ok ? '..@$E' : from;
  const result = [
    'The runner wants cell 2. A crate occupies it.',
    'The crate needs cell 3. It contains ' +
      (ok ? 'clear floor' : near === '~' ? 'an echo' : 'a ' + tiles[near]) +
      '.',
    ok
      ? 'Propose 1 → 2 and push 2 → 3. The input still describes the original room.'
      : 'Propose 1 → 1 with push = null. Both positions stay put.',
    ok
      ? 'Both changes land together. The runner stands where the crate was.'
      : 'Neither object moved. No rollback needed.',
  ][step];
  return (
    <Lab
      title="Two questions before one push"
      result={result}
      reset={() => {
        set(0);
        seek(0);
      }}
    >
      <Choices
        options={['Space', 'Wall', 'Crate', 'Echo']}
        current={mode}
        select={(m) => {
          set(m);
          seek(0);
        }}
      />
      <VaultMap rows={[step === 3 ? final : from]} mark={step === 0 ? [2] : step === 1 ? [3] : []} numbers />
      <Steps at={step} seek={seek} max={3} label={['Test crate', 'Propose', 'Commit', 'Done'][step]} />
    </Lab>
  );
}
export function Circuit() {
  const [weights, toggle] = useState(1),
    [count, set] = useState(2);
  const occupied = Array.from({ length: count }, (_, i) => !!(weights & (1 << i)));
  const every = occupied.every(Boolean);
  const powered = count > 0 && every;
  const values = occupied.map((v) => (v ? 'true' : 'false')).join(', ');
  const row = occupied.map((v) => (v ? '$' : 'a')).join('.');
  return (
    <Lab
      title="Wire channel A"
      reset={() => {
        toggle(1);
        set(2);
      }}
      result={`[${values}].every(Boolean) → ${every}. ${count ? 'Door A is ' + (powered ? 'open.' : 'closed. How many weights are missing?') : 'With zero plates the extra count check keeps A closed.'}`}
    >
      <Choices
        options={['No plates', 'One plate', 'Two plates', 'Three plates']}
        current={count}
        select={set}
      />
      <VaultMap
        rows={[(row || '.').padEnd(6, '.') + 'AE']}
        mark={[]}
        open={powered}
        hot={occupied.map((_, i) => i * 2)}
      />
      <div className="lab-actions">
        {occupied.map((v, i) => (
          <button className="btn small" key={i} aria-pressed={v} onClick={() => toggle(weights ^ (1 << i))}>
            Weight {i + 1}
          </button>
        ))}
      </div>
    </Lab>
  );
}
const claims = [
  {
    room: '.*$.E',
    after: '..*$E',
    a: '2 → 3',
    b: '2 → 3',
    result: 'Identical claims. Both actors enter cell 2 and the crate moves once.',
  },
  {
    room: '~$.$@',
    after: '~$.$@',
    a: '1 → 2',
    b: '3 → 2',
    result: 'The destinations match but the origins differ. Refuse both pushes.',
  },
  {
    room: '.~$@.',
    after: '.~$@.',
    a: '2 → 3',
    b: '2 → 1',
    result: 'A proposal cannot push into another actor’s starting cell. Both stop before resolution.',
  },
  {
    room: '~$..@',
    after: '.~$@.',
    a: '1 → 2',
    b: 'walk 4 → 3',
    result: 'These plans coexist. The crate lands on 2 and the runner enters 3.',
  },
];
export function Claims() {
  const [i, set] = useState(1),
    [revealed, show] = useState(false);
  const trial = claims[i];
  return (
    <Lab
      title="Whose push survives?"
      result={
        revealed
          ? trial.result
          : 'Mint is the echo, peach is the live runner. Check the starting cells and the requested destinations.'
      }
      reset={() => {
        set(1);
        show(false);
      }}
    >
      <Choices
        options={['Together', 'Pinch', 'Opposed', 'Passing']}
        current={i}
        select={(i) => {
          set(i);
          show(false);
        }}
      />
      <VaultMap rows={[revealed ? trial.after : trial.room]} numbers />
      <div className="lab-actions">
        <code>Echo {trial.a}</code>
        <code>Live {trial.b}</code>
        <button type="button" className="btn primary small" onClick={() => show(!revealed)}>
          {revealed ? 'Show start' : 'Resolve'}
        </button>
      </div>
    </Lab>
  );
}
export function Phase() {
  const [i, seek] = useState(0);
  const lines = ['.a~.@AE', '.a~.@AE', '.a~.@AE', '.~..@AE', '.~..@AE', '.~..@AE', '.~...@E'];
  const notes = [
    'A samples the empty plate.',
    'The echo asks to move left. The runner asks to enter A.',
    'A was closed at the start. Only the echo can move.',
    'Commit. The plate now lights up. One beat is over.',
    'Read the same plate again. A is now open.',
    'The echo waits. The runner can enter A.',
    'Both plans are settled. Door power on beat two came from the end of beat one.',
  ];
  return (
    <Lab title="Which beat opens the door?" reset={() => seek(0)} result={notes[i]}>
      <VaultMap rows={[lines[i]]} open={i >= 4} mark={[i < 3 ? 5 : 1]} hot={[1]} />
      <div className="lab-actions">
        <code>Beat {i < 4 ? 1 : 2}</code>
        <code>A in use = {String(i >= 4)}</code>
      </div>
      <Steps
        at={i}
        seek={seek}
        max={6}
        label={['Propose', 'Check', 'Commit', 'Sample again', 'Propose', 'Commit', 'Done'][i]}
      />
    </Lab>
  );
}

function corridor(tape: string | null, track: string) {
  let runner = 3,
    echo = tape === null ? -1 : 3,
    used = 0,
    open = false;
  const walk = (cell: number, key: string) => {
    const next = Math.max(0, Math.min(6, cell + (key === 'L' ? -1 : key === 'R' ? 1 : 0)));
    return next === 4 && !open ? cell : next;
  };
  for (const key of track) {
    if (runner === 6) break;
    open = echo === 0 || runner === 0;
    if (tape !== null) echo = walk(echo, tape[used] ?? '.');
    runner = walk(runner, key);
    used++;
  }
  const row = [...'a...A.E']
    .map((tile, id) => (id === runner ? (id === echo ? '*' : '@') : id === echo ? '~' : tile))
    .join('');
  return { row, runner, echo, used, open: echo === 0 || runner === 0, won: runner === 6 };
}
function TapeRow({ name, tape, cursor }: { name: string; tape: string; cursor: number }) {
  return (
    <div className="tape-row">
      <span>{name}</span>
      {Array.from({ length: 7 }, (_, i) => (
        <b key={i} className={i + 1 === cursor ? 'current' : i < cursor ? 'read' : ''}>
          {tape[i] ?? '·'}
        </b>
      ))}
    </div>
  );
}
export function Tape() {
  const [type, set] = useState(0),
    [beat, seek] = useState(4);
  const tape = ['LLL', 'LL', 'LLLR'][type],
    track = 'RRRRRRR';
  const view = corridor(tape, track.slice(0, beat));
  return (
    <Lab
      title="Take away one input"
      reset={() => {
        set(0);
        seek(4);
      }}
      result={
        view.won
          ? 'The runner reached E. Extra recorded input would be impossible.'
          : !beat
            ? 'Both actors start at cell 3.'
            : `Echo ${tape[beat - 1] ?? 'waits'} · Runner R. ${view.runner === 3 ? 'The runner bumped A.' : view.runner === 4 ? 'The runner entered A.' : 'The runner moved away.'} ${view.open ? 'A will be open next beat.' : 'A will be closed next beat.'}`
      }
    >
      <Choices options={['LLL', 'LL', 'LLLR']} current={type} select={set} />
      <VaultMap rows={[view.row]} open={view.open} hot={[0]} numbers />
      <div>
        <TapeRow name="Echo" tape={tape} cursor={view.used} />
        <TapeRow name="Live" tape={track} cursor={view.used} />
      </div>
      <Range label="Beat" value={beat} onChange={seek} max={7} />
    </Lab>
  );
}
export function Seal() {
  const [tape, seal] = useState<string | null>(null),
    [track, record] = useState('');
  const world = corridor(tape, track);
  const reset = () => {
    record('');
    seal(null);
  };
  return (
    <Lab
      title="Escape in seven live beats"
      reset={reset}
      result={
        world.won
          ? 'Escaped. Both tracks share one clock. The sealed tape still has ' + tape?.length + ' inputs.'
          : track.length === 7
            ? 'Out of time. Undo a beat or try another recording.'
            : tape === null
              ? 'Get to the blue plate. Seal a walk to replay it from spawn.'
              : 'The mint echo repeats your first walk. ' + (world.open ? 'A is powered.' : 'A is closed.')
      }
    >
      <VaultMap rows={[world.row]} open={world.open} hot={[0]} />
      <div>
        <TapeRow name="Echo" tape={tape ?? ''} cursor={track.length} />
        <TapeRow name="Live" tape={track} cursor={track.length} />
      </div>
      <div className="lab-actions">
        {['Left', 'Wait', 'Right'].map((label, i) => (
          <button
            className="btn small"
            type="button"
            key={label}
            disabled={world.won || track.length >= 7}
            onClick={() => record(track + 'L.R'[i])}
          >
            {label}
          </button>
        ))}
        <button
          className="btn small"
          type="button"
          disabled={!track}
          onClick={() => record(track.slice(0, -1))}
        >
          Undo
        </button>
        <button
          className="btn primary small"
          type="button"
          disabled={tape !== null || !track || world.won}
          onClick={() => {
            seal(track);
            record('');
          }}
        >
          Seal echo
        </button>
      </div>
    </Lab>
  );
}
const valid = '{"v":1,"level":"borrowed-time","tapes":["LLL"],"track":"RRRRRR"}';
function examine(text: string) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return 'Syntax error. The text could not be parsed.';
  }
  if (data?.v !== 1 || data.level !== 'borrowed-time')
    return 'Wrong room or version. A recording needs the matching rules.';
  if (!Array.isArray(data.tapes) || data.tapes.length > 1) return 'This room has one echo slot.';
  if (
    data.tapes.includes('') ||
    [...data.tapes, data.track].some((t) => typeof t !== 'string' || !/^[URDL.]{0,7}$/.test(t))
  )
    return 'Check each tape for unknown commands, empty echoes and the seven-beat limit.';
  const run = corridor(data.tapes[0] ?? null, data.track);
  if (run.used < data.track.length)
    return (
      'Unreachable history. The runner escaped on beat ' +
      run.used +
      ' so no more moves could have been recorded.'
    );
  return run.won
    ? 'A legal win in ' + run.used + ' beats.'
    : 'A legal save at beat ' +
        run.used +
        '. Play can continue' +
        (run.used === 7 ? ' after undoing an input.' : '.');
}
export function Codec() {
  const [sample, write] = useState(valid);
  const choices = [
    valid,
    valid.slice(0, -1),
    valid.replace('RR', 'R?'),
    valid.replace('RR', 'RRR'),
    valid.replace('RRRRRR', 'RR'),
  ];
  return (
    <Lab title="A save that lies" reset={() => write(valid)} result={examine(sample)}>
      <Choices
        options={['Win', 'Broken JSON', 'Bad key', 'After win', 'In progress']}
        current={choices.indexOf(sample)}
        select={(i) => write(choices[i])}
      />
      <textarea
        className="replay-sample"
        spellCheck={false}
        aria-label="Borrowed Time save"
        rows={3}
        maxLength={500}
        value={sample}
        onChange={(e) => write(e.target.value)}
      />
    </Lab>
  );
}
function expand(withCrate: boolean) {
  const queue = [{ actor: 4, box: 5, path: '' }],
    seen = new Set<string>();
  const key = (a: number, b: number) => (withCrate ? a + ',' + b : String(a));
  seen.add(key(4, 5));
  const trace = [];
  while (queue.length) {
    const state = queue.shift()!;
    const { actor, box, path } = state;
    if (actor !== 0)
      for (const dx of [-1, 1]) {
        const a = actor + dx,
          b = a === box ? box + dx : box;
        if (a < 0 || a > 6 || b > 6 || b < 0 || (a === 2 && box !== 6)) continue;
        if (seen.has(key(a, b))) continue;
        seen.add(key(a, b));
        queue.push({ actor: a, box: b, path: path + (dx < 0 ? 'L' : 'R') });
      }
    trace.push({ ...state, queue: queue.map((q) => key(q.actor, q.box)) });
    if (actor === 0) break;
  }
  return trace;
}
export function Witness() {
  const [only, choose] = useState(1),
    [at, seek] = useState(0);
  const trace = expand(only === 0),
    frame = trace[at],
    last = at === trace.length - 1;
  const row = [...'E.A...a']
    .map((tile, i) => (i === frame.actor ? '@' : i === frame.box ? '$' : tile))
    .join('');
  return (
    <Lab
      title="The solver that missed an exit"
      reset={() => {
        choose(1);
        seek(0);
      }}
      result={
        frame.actor === 0
          ? 'Found a solo escape in ' + frame.path.length + ' beats. The crate stayed on the switch.'
          : last
            ? 'Queue empty. The runner could return to cell 4 with the crate on a. The key “4” discarded that new world.'
            : `Inspect cell ${frame.actor} with crate at ${frame.box}. ${frame.box === 6 ? 'The door is open.' : 'The door is closed.'}${frame.actor === 4 && frame.box === 6 ? ' We have been here before with a different crate position.' : ''}`
      }
    >
      <Choices
        options={['Runner + crate', 'Runner only']}
        current={only}
        select={(i) => {
          choose(i);
          seek(0);
        }}
      />
      <VaultMap rows={[row]} numbers open={frame.box === 6} hot={[6]} />
      <div className="lab-actions">
        <code>Path {frame.path || '∅'}</code>
        <code>Queue {frame.queue.map((key) => '[' + key + ']').join(' ') || 'empty'}</code>
      </div>
      <Steps at={at} seek={seek} max={trace.length - 1} label="Inspect next" />
    </Lab>
  );
}
export function Cabinet() {
  const [echoes, count] = useState(2),
    [beats, move] = useState(12),
    [mask, set] = useState(5);
  const title = ['Receiving', 'Borrowed Time', 'Crossing Hour', 'Freight Lift'];
  const unlocked = title.map((_, i) => (mask & ((1 << i) - 1)) === (1 << i) - 1);
  const choose =
    echoes !== 1
      ? echoes < 1
        ? 'Replace. Fewer echoes win first.'
        : 'Keep the old recording. It uses fewer echoes.'
      : beats < 14
        ? 'Replace. The echo counts tie and the new replay is shorter.'
        : beats === 14
          ? 'Keep the earlier recording on an exact tie.'
          : 'Keep the shorter run.';
  return (
    <Lab
      title="Two independent decisions"
      reset={() => {
        count(2);
        move(12);
        set(5);
      }}
      result={
        choose +
        ' ' +
        unlocked.filter(Boolean).length +
        ' of 4 rooms available. The first missing win still leaves that room playable.'
      }
    >
      <div className="lab-actions">
        <code>Best · 1 echo · 14 beats</code>
      </div>
      <Range label="New echoes" value={echoes} onChange={count} max={2} />
      <Range label="Total beats" value={beats} onChange={move} min={6} max={20} />
      <div className="cabinet-saves">
        {title.map((name, i) => (
          <button
            type="button"
            key={name}
            className="kick"
            aria-pressed={!!(mask & (1 << i))}
            onClick={() => set(mask ^ (1 << i))}
          >
            <b>{i + 1}</b>
            <span>
              {name} · {mask & (1 << i) ? 'saved' : 'missing'}
            </span>
            <span>{unlocked[i] ? 'Open' : 'Locked'}</span>
          </button>
        ))}
      </div>
    </Lab>
  );
}
