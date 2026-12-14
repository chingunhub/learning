import { useState, type CSSProperties } from 'react';
import { Lab } from './Lab';
import { Choices, Range, Steps } from './LabWidgets';
import { PIECE_COLORS } from './GridViz';
import {
  double,
  firstO,
  laneEvents,
  layerCounts,
  overhang,
  pocket,
  puzzleFrame,
  single,
  split,
  tapeFault,
  twoO,
  underRoof,
} from './replayModel';
import '../styles/replayLabs.css';

const labels: Record<string, string> = { L: 'Left', R: 'Right', X: 'Drop', C: 'Turn', S: 'Slide', D: 'Down' };
const repeat = (n: number) => '.'.repeat(n);
const cellAt = (n: number, c: number, ink = 'T') => repeat(c) + ink + repeat(n - c - 1);
const sec = (frame: number) => (frame / 50).toFixed(2) + ' s';

function Well({
  rows,
  title,
  cells,
  action,
}: {
  rows: string[];
  title: string;
  cells?: string[];
  action?: (r: number, c: number) => void;
}) {
  return (
    <div className="reel-well">
      <span>{title}</span>
      <div
        className="reel-grid"
        style={{ '--r-cols': rows[0].length } as CSSProperties}
        role={action ? 'group' : 'img'}
        aria-label={title + ' · ' + rows.join(' / ')}
      >
        {rows.map((row, r) =>
          [...row].map((ch, c) => {
            const id = r + ',' + c;
            const style = { '--r-cell': ch === '#' ? '#7292ad' : PIECE_COLORS[ch] } as CSSProperties;
            const cls = [ch !== '.' ? 'filled' : '', cells?.includes(id) ? 'marked' : ''].join(' ');
            return action ? (
              <button
                type="button"
                className={cls}
                key={id}
                style={style}
                onClick={() => action(r, c)}
                aria-label={`Row ${r}, column ${c}`}
                aria-pressed={ch !== '.'}
              />
            ) : (
              <i className={cls} key={id} style={style} />
            );
          }),
        )}
      </div>
    </div>
  );
}

function Strip({
  events,
  n,
  pick,
  label,
  cut,
}: {
  events: string;
  n: number;
  pick?: (index: number) => void;
  label: string;
  cut?: number;
}) {
  const keys = events.replaceAll('.', '').length;
  return (
    <div className="reel-lane">
      <div className="reel-label">
        <b>{label}</b>
        <span>
          {keys} {keys === 1 ? 'key' : 'keys'} · {events.length} {events.length === 1 ? 'frame' : 'frames'}
        </span>
      </div>
      <div className="reel-marks">
        {[...events].map((key, i) => {
          const at = i + 1;
          const desc = `Frame ${at} · ${labels[key] ?? 'Quiet'}`;
          const content = (
            <>
              {key === '.' ? '·' : key}
              <small>{at}</small>
            </>
          );
          const props = {
            'data-command': key,
            'data-here': at === n,
            'data-shared': cut !== undefined && at <= cut,
            title: desc,
          };
          return pick ? (
            <button key={i} type="button" aria-label={desc} {...props} onClick={() => pick(at)}>
              {content}
            </button>
          ) : (
            <span key={i} {...props}>
              {content}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export function StartTape() {
  const [events, set] = useState('');
  const [frame, seek] = useState(0);
  const log = [...events].flatMap((key, i) => (key === '.' ? [] : [i + 1 + ' ' + key]));
  return (
    <Lab
      title="What survives a pause?"
      reset={() => {
        set('');
        seek(0);
      }}
      result={
        !events
          ? 'Record two inputs with a pause between them. Watch the clock and the list separately.'
          : events.length +
            (events.length === 1 ? ' frame · ' : ' frames · ') +
            sec(events.length) +
            '. ' +
            (events.length - log.length) +
            ' quiet. ' +
            (frame ? 'Frame ' + frame + ' carries ' + (labels[events[frame - 1]] ?? 'no command') + '.' : '')
      }
    >
      <div className="reel-stage">
        <Strip label="Clock" n={frame} events={events || ''} pick={seek} />
        <div className="reel-label">
          <b>Stored marks</b>
          <span>{log.length}</span>
        </div>
        <div className="reel-log">{log.length ? log.map((mark) => <b key={mark}>{mark}</b>) : 'Empty'}</div>
      </div>
      <div className="lab-actions">
        {['L', 'R', '.', '..........', 'X'].map((x) => (
          <button
            type="button"
            className="btn small"
            key={x}
            disabled={events.length + x.length > 24}
            onClick={() => {
              set(events + x);
              seek(events.length + x.length);
            }}
          >
            {labels[x] ?? 'Wait ' + x.length}
          </button>
        ))}
      </div>
    </Lab>
  );
}

export function OrderOfPlay() {
  const [order, switchTo] = useState(0),
    [n, seek] = useState(2);
  const col = n === 0 || order === 1 ? 3 : 2,
    row = order === 1 && n > 0 ? 3 : 2;
  const board = Array.from({ length: 5 }, (_, r) =>
    Array.from({ length: 6 }, (_, c) => (r === row && c === col ? 'L' : r === 3 && c < 3 ? '#' : '.')).join(
      '',
    ),
  );
  const labels = order === 0 ? ['Left', 'Gravity'] : ['Gravity', 'Left'];
  return (
    <Lab
      title="One step, two orders"
      reset={() => {
        switchTo(0);
        seek(2);
      }}
      result={
        !n
          ? 'The piece starts beside the edge. One gravity step is due.'
          : 'Row ' +
            row +
            ' · column ' +
            col +
            '. ' +
            (n === 1
              ? 'The first move succeeds. Predict the next collision.'
              : order === 0
                ? 'Left puts the piece over the ledge. Gravity is blocked.'
                : 'Gravity drops the piece beside the ledge. Left is blocked.')
      }
    >
      <div className="reel-stage reel-columns">
        <Well rows={board} title="A one-cell piece" cells={n === 2 ? ['3,2'] : ['2,3']} />
        <div className="reel-path">
          {labels.map((step, i) => (
            <div key={step} data-state={n > i ? (i === 0 ? 'yes' : 'no') : 'wait'}>
              <b>
                {i + 1} · {step}
              </b>
              <span>{n <= i ? 'Pending' : i === 0 ? 'Moved' : 'Blocked'}</span>
            </div>
          ))}
        </div>
      </div>
      <Choices
        options={['Input first', 'Gravity first']}
        current={order}
        select={switchTo}
        label="Update order"
      />
      <Steps at={n} max={2} seek={seek} label="Advance" />
    </Lab>
  );
}

export function Playhead() {
  const tape = '.L..C.X.';
  const [n, seek] = useState(0),
    [from, save] = useState(0);
  const move = (next: number) => {
    save(n);
    seek(next);
  };
  const calls = n < from ? n : n - from;
  const index = [...tape.slice(0, n)].filter((c) => c !== '.').length;
  const turned = n >= 5;
  const c = n >= 2 ? 2 : 3;
  const row = n >= 7 ? 3 : 0;
  const side = turned ? ['.T.', '.TT', '.T.'] : ['.T.', 'TTT', '...'];
  const board = Array.from({ length: 6 }, (_, i) => repeat(c) + (side[i - row] ?? '...') + repeat(5 - c));
  return (
    <Lab
      title="Move a working reader"
      reset={() => {
        seek(0);
        save(0);
      }}
      result={
        (n < from
          ? 'Rewind from ' + from + '. Start at zero. '
          : n === from
            ? 'Already there. '
            : 'Continue from ' + from + '. ') +
        calls +
        (calls === 1 ? ' call' : ' calls') +
        ' to drive. The next unread mark is ' +
        ['Left at 2', 'Turn at 5', 'Drop at 7', 'past the end'][index] +
        '.'
      }
    >
      <div className="reel-stage">
        <div className="reel-columns">
          <Well title={n >= 7 ? 'Locked' : 'Falling'} rows={board} />
          <div className="reel-path">
            <div>
              <span>Frame</span>
              <b>{n}</b>
            </div>
            <div>
              <span>Event index</span>
              <b>{index}</b>
            </div>
            <div>
              <span>Steps taken</span>
              <b>{calls}</b>
            </div>
          </div>
        </div>
        <Strip label="Tap to seek" events={tape} n={n} pick={move} />
      </div>
      <Range label="Playhead" max={tape.length} value={n} onChange={move} />
      <div className="lab-actions">
        {[0, 3, 7].map((x) => (
          <button type="button" key={x} className="btn small" onClick={() => move(x)}>
            Frame {x}
          </button>
        ))}
      </div>
    </Lab>
  );
}

export function SecondTake() {
  const source = '.LC..X..';
  const [cut, change] = useState(4),
    [side, choose] = useState(1);
  const suffix = ['LX', 'RX', 'X'][side];
  const branch = source.slice(0, cut) + suffix;
  return (
    <Lab
      title="Which moves are yours?"
      reset={() => {
        change(4);
        choose(1);
      }}
      result={
        'The first ' +
        cut +
        ' frames belong to both takes. New input starts at ' +
        (cut + 1) +
        '. ' +
        (cut >= 6
          ? 'The original X has already locked the first piece.'
          : 'You still control the first piece.')
      }
    >
      <div className="reel-stage">
        <Strip label="Original" events={source} n={cut} cut={cut} pick={change} />
        <Strip label="Second take" events={branch} n={cut} cut={cut} />
        <div className="reel-label">
          <span>Teal · copied</span>
          <span>New ending · {suffix}</span>
        </div>
      </div>
      <Range label="Cut after" value={cut} onChange={change} max={source.length} />
      <Choices
        label="New inputs"
        options={['Left + drop', 'Right + drop', 'Just drop']}
        current={side}
        select={choose}
      />
    </Lab>
  );
}

export function Divergence() {
  const a = [4, 4, 3, 3, 4, 4, 5, 4, 4];
  const [n, seek] = useState(8),
    [edit, choose] = useState(0);
  const b = edit === 1 ? [4, 4, 3, 3, 4, 4, 4, 4, 4] : edit === 2 ? a : a.map(() => 4);
  const first = a.findIndex((x, i) => x !== b[i]);
  const col = (number: number) => ['.........', cellAt(9, number), '.........'];
  const delta = a[n] !== b[n];
  return (
    <Lab
      title="Same ending, different history"
      reset={() => {
        seek(8);
        choose(0);
      }}
      result={
        'Frame ' +
        n +
        '. ' +
        (delta ? 'The columns differ. ' : 'The pictures agree here. ') +
        (first === -1
          ? 'All nine states match.'
          : first === n
            ? 'This is the earliest disagreement.'
            : 'Does a matching endpoint rule out an earlier change?')
      }
    >
      <div className="reel-stage">
        <div className="reel-columns">
          <Well rows={col(a[n])} title={'A · column ' + a[n]} />
          <Well rows={col(b[n])} title={'B · column ' + b[n]} />
        </div>
        <Strip label="A" events=".L.R.RL." n={n} pick={seek} />
        <Strip label="B" events={['........', '.L.R....', '.L.R.RL.'][edit]} n={n} pick={seek} />
      </div>
      <Choices
        options={['Wait', 'Copy first pair', 'Copy both']}
        current={edit}
        select={choose}
        label="Track B"
      />
      <div className="lab-actions">
        <button className="btn small" type="button" onClick={() => seek(Math.max(n - 1, 0))} disabled={!n}>
          Back
        </button>
        <button className="btn primary small" type="button" onClick={() => seek(first)} disabled={first < 0}>
          First change
        </button>
        <button className="btn small" type="button" onClick={() => seek(8)}>
          End
        </button>
      </div>
    </Lab>
  );
}

const valid = '{"version":1,"frames":9,"inputs":[[2,"L"],[7,"X"]]}';
const samples = [
  valid,
  valid.slice(0, -1),
  valid.replace('7,', '2,'),
  valid.replace('9,', '6,'),
  valid.replace('9,', '9,"score":9999,'),
];
export function CarryRun() {
  const [text, edit] = useState(samples[2]);
  const { step, why } = tapeFault(text);
  return (
    <Lab title="Would you load this file?" reset={() => edit(samples[2])} result={why}>
      <div className="reel-stage">
        <label className="reel-label" htmlFor="reel-file">
          <b>Editable fields</b>
          <span>Fixed start · seed 42</span>
        </label>
        <textarea
          id="reel-file"
          aria-label="Recording fields"
          value={text}
          maxLength={500}
          rows={3}
          spellCheck={false}
          onChange={(e) => edit(e.target.value)}
        />
        <div className="reel-checks">
          {['JSON', 'Version', 'Length', 'Pairs'].map((label, i) => (
            <span key={label} data-state={i < step ? 'yes' : i === step ? 'no' : 'wait'}>
              {label}
              <b>{i < step ? 'Pass' : i === step ? 'Fail' : '—'}</b>
            </span>
          ))}
        </div>
      </div>
      <Choices
        options={['Clean', 'Truncated', 'Duplicate', 'Too short', 'Fake score']}
        current={samples.indexOf(text)}
        label="File example"
        select={(n) => edit(samples[n])}
      />
    </Lab>
  );
}

export function PaintWell() {
  const start = ['..........', '..#.......', '..#.......', '###.....##'];
  const [strokes, add] = useState<number[][][]>([]),
    [mode, select] = useState(0);
  const rows = start.map((row) => [...row]);
  for (const stroke of strokes)
    for (const [r, c] of stroke)
      rows[r][c] = mode === 0 ? '#' : mode === 1 ? (rows[r][c] === '#' ? '.' : '#') : '.';
  const pass = [
    [2, 3],
    [2, 4],
    [2, 5],
    [2, 4],
    [2, 6],
  ];
  const marks = strokes.at(-1)?.map((cell) => cell.join(','));
  return (
    <Lab
      title="A brush with a shaky hand"
      reset={() => {
        add([]);
        select(0);
      }}
      result={
        !strokes.length
          ? 'Run the sample stroke through columns 3, 4, 5, 4, 6. Predict the fate of column 4.'
          : 'Row 2, column 4 is ' +
            (rows[2][4] === '#' ? 'filled' : 'empty') +
            '. ' +
            (mode === 1 ? 'Every visit flips the cell.' : 'Repeating the same ink has no extra effect.') +
            ' Undo restores the whole previous stroke.'
      }
    >
      <div className="reel-stage">
        <Well
          rows={rows.map((r) => r.join(''))}
          title="Tap a cell or trace the stroke"
          action={(r, c) => add([...strokes, [[r, c]]])}
          cells={marks}
        />
        <div className="reel-log" aria-label="Last stroke">
          {(strokes.at(-1) ?? pass).map(([r, c], i) => (
            <b key={i}>
              [{r},{c}]
            </b>
          ))}
        </div>
      </div>
      <Choices
        options={['Paint', 'Toggle', 'Erase']}
        current={mode}
        select={select}
        label="Interpret all visits"
      />
      <div className="lab-actions">
        <button type="button" className="btn small primary" onClick={() => add([...strokes, pass])}>
          Run stroke
        </button>
        <button
          type="button"
          className="btn small"
          onClick={() => add(strokes.slice(0, -1))}
          disabled={!strokes.length}
        >
          Undo
        </button>
      </div>
    </Lab>
  );
}

export function ShareBoard() {
  const [value, set] = useState(0);
  const bits = value.toString(2).padStart(10, '0');
  const code = value.toString(36).padStart(2, '0');
  const weights = [...bits].map((_, i) => 2 ** (9 - i));
  const sum = weights.filter((_, i) => bits[i] === '1');
  return (
    <Lab
      title="A row is a binary number"
      reset={() => set(0)}
      result={
        (sum.length ? sum.join(' + ') : 'No blocks') +
        ' = ' +
        value +
        '. ' +
        (value === 1023
          ? 'All ten cells are full. This fits in two digits, but the workshop refuses pre-cleared rows.'
          : 'Base 36 saves this row as ' + code + '.')
      }
    >
      <div className="reel-stage">
        <div className="reel-label">
          <b>Left wall</b>
          <span>Right wall</span>
        </div>
        <div className="reel-bits">
          {weights.map((w, i) => (
            <button
              type="button"
              aria-label={'Column ' + i + ' · weight ' + w}
              aria-pressed={bits[i] === '1'}
              key={w}
              onClick={() => set(bits[i] === '1' ? value - w : value + w)}
            >
              <small>{w}</small>
              <b>{bits[i]}</b>
            </button>
          ))}
        </div>
        <div className="reel-values">
          <span>
            Binary<b>{bits}</b>
          </span>
          <span>
            Decimal<b>{value}</b>
          </span>
          <span>
            Code<b>{code}</b>
          </span>
        </div>
      </div>
      <Choices
        label="Draw a row"
        options={['Empty', 'Two corners', 'Bridge', 'Full']}
        current={[0, 513, 903, 1023].indexOf(value)}
        select={(i) => set([0, 513, 903, 1023][i])}
      />
    </Lab>
  );
}

export function JudgeFinish() {
  const [turn, choose] = useState(0),
    [locked, lock] = useState(false);
  const after = turn ? double : single;
  const before = turn ? underRoof : overhang;
  return (
    <Lab
      title="One extra turn"
      reset={() => {
        choose(0);
        lock(false);
      }}
      result={
        locked
          ? turn
            ? 'CSCX · Full T-spin double. Two lines, 950 points. The roof is still there, so the well is not empty.'
            : 'CSX · Ordinary single. One line, 100 points. The unfilled cell at column 3 broke the double.'
          : turn
            ? 'The arm now fits under the roof. Predict the number of full rows.'
            : 'The slide stopped at the floor. You can lock here or turn once more.'
      }
    >
      <div className="reel-stage">
        <div className="reel-columns">
          <Well rows={before} title={turn ? 'After the turn' : 'After the slide'} cells={['1,3']} />
          <Well rows={locked ? after : pocket} title={locked ? 'After clearing' : 'Initial well'} />
        </div>
        <Strip
          events={turn ? 'CSC' + (locked ? 'X' : '') : 'CS' + (locked ? 'X' : '')}
          n={locked ? (turn ? 4 : 3) : turn ? 3 : 2}
          label={locked ? 'Locked' : 'In play'}
        />
      </div>
      <div className="lab-actions">
        <button
          type="button"
          className="btn small"
          onClick={() => {
            choose(0);
            lock(false);
          }}
        >
          Back to slide
        </button>
        <button
          type="button"
          className="btn small"
          onClick={() => {
            choose(1);
            lock(false);
          }}
          disabled={!!turn && !locked}
        >
          Turn
        </button>
        <button type="button" className="btn small primary" onClick={() => lock(true)} disabled={locked}>
          Drop now
        </button>
      </div>
    </Lab>
  );
}

export function FindRoute() {
  const [rule, choose] = useState(0),
    [depth, move] = useState(2);
  const counts = layerCounts[rule];
  const n = Math.min(counts.length - 1, depth);
  const [seen, waiting, answers] = counts[n];
  const reached = n >= 3 && !rule;
  return (
    <Lab
      title="Can the search see a spin?"
      reset={() => {
        choose(0);
        move(2);
      }}
      result={
        (waiting === 0 ? 'Queue empty. ' : 'Layer ' + n + '. ') +
        (reached
          ? 'The path CSC is reachable. X now earns a double.'
          : rule
            ? 'Stopping on contact prunes the last rotation. The double is out of reach.'
            : n === 2
              ? 'CS is resting. Expand the neighbours once more.'
              : 'Look for the path C, then S.')
      }
    >
      <div className="reel-stage">
        <div className="reel-columns">
          <Well
            rows={n < 2 ? pocket : reached ? underRoof : overhang}
            title={n < 2 ? 'Pocket' : reached ? 'C · S · C' : 'C · S'}
          />
          <div className="reel-path">
            <div data-state={n >= 1 ? 'yes' : 'wait'}>
              <b>C</b>
              <span>Turn</span>
            </div>
            <div data-state={n >= 2 ? 'yes' : 'wait'}>
              <b>S</b>
              <span>Slide</span>
            </div>
            <div data-state={reached ? 'yes' : rule ? 'no' : 'wait'}>
              <b>C</b>
              <span>{rule ? 'Pruned' : 'Turn again'}</span>
            </div>
          </div>
        </div>
        <div className="reel-hist" role="group" aria-label="Queue size after each layer">
          {counts.map((entry, i) => (
            <button
              type="button"
              key={i}
              aria-pressed={n === i}
              title={'Layer ' + i + ' · ' + entry[1] + ' waiting'}
              aria-label={'Layer ' + i}
              onClick={() => move(i)}
              data-reached={i <= n}
            >
              <i style={{ height: Math.max(7, entry[1] * 0.92) + '%' }} />
            </button>
          ))}
        </div>
        <div className="reel-values">
          <span>
            Visited<b>{seen}</b>
          </span>
          <span>
            Waiting<b>{waiting}</b>
          </span>
          <span>
            Landings<b>{answers}</b>
          </span>
        </div>
      </div>
      <Choices
        current={rule}
        select={(k) => {
          choose(k);
          move(Math.min(n, layerCounts[k].length - 1));
        }}
        label="At the floor"
        options={['Keep exploring', 'Stop at floor']}
      />
      <Steps at={n} max={counts.length - 1} seek={move} label="Next layer" />
      <button type="button" className="btn small" onClick={() => move(counts.length - 1)}>
        Empty the queue
      </button>
    </Lab>
  );
}

export function ProvePuzzle() {
  const [budget, set] = useState(1),
    [extra, choose] = useState(0);
  const used = Math.min(budget, extra ? 10 : 2);
  const win = !extra && budget >= 2;
  const status = win ? 'Solved' : used === 10 ? 'Impossible' : 'Limit';
  const paint = (rows: string[]) => (extra ? ['#.........', ...rows.slice(1)] : rows);
  const paths = ['X', 'LX', 'RX', 'LLX', 'RRX', 'LLLX', 'RRRX', 'LLLLX', 'RRRRX'];
  return (
    <Lab
      title="How far did the proof get?"
      reset={() => {
        choose(0);
        set(1);
      }}
      result={
        status +
        ' · ' +
        used +
        (used === 1 ? ' board examined. ' : ' boards examined. ') +
        (win
          ? 'X then LLX fills the two gaps and clears everything.'
          : used === 10
            ? 'All nine first placements failed to produce a winning second move.'
            : budget === 0
              ? 'The starting board is still waiting.'
              : 'You still have unexplored boards. Can you justify a verdict?')
      }
    >
      <div className="reel-stage">
        <div className="reel-columns">
          <Well rows={paint(split)} title="Two squares left" />
          <Well
            rows={paint(win ? twoO : budget ? firstO : split)}
            title={win ? 'Before clearing' : budget ? 'First branch' : 'Unvisited'}
            cells={extra ? ['0,0'] : []}
          />
        </div>
        <div className="reel-label">
          <b>First drop choices</b>
          <span>{Math.max(0, used - 1)} / 9 checked</span>
        </div>
        <div className="reel-branches">
          {paths.map((path, i) => (
            <span key={path} data-state={i >= used - 1 ? 'wait' : win ? 'yes' : 'no'}>
              {path}
            </span>
          ))}
        </div>
      </div>
      <Range label="Board budget" value={budget} max={10} onChange={set} />
      <Choices label="Board" options={['Split pair', 'Add a block']} select={choose} current={extra} />
    </Lab>
  );
}

export function RaceBest() {
  const [n, seek] = useState(113),
    [delta, move] = useState(-1);
  const you = 114 + delta,
    them = 114;
  const count = (end: number) => laneEvents(end).filter((t) => t <= n).length;
  const winner =
    n < Math.min(you, them) ? 'No winner yet' : delta === 0 ? 'Tie' : delta < 0 ? 'You win' : 'Ghost wins';
  return (
    <Lab
      title="Which finish is visible?"
      reset={() => {
        seek(113);
        move(-1);
      }}
      result={
        'Frame ' +
        n +
        ' · ' +
        sec(n) +
        '. ' +
        winner +
        '. ' +
        (n < Math.min(you, them)
          ? 'Both finishes are still ahead.'
          : n < Math.max(you, them)
            ? 'Only one finish has happened.'
            : 'Both times are known. Compare the two winning frames.')
      }
    >
      <div className="reel-stage">
        <div className="reel-columns">
          <Well rows={puzzleFrame(count(you))} title={'You · ' + (n >= you ? sec(you) : 'racing')} />
          <Well rows={puzzleFrame(count(them))} title={'Ghost · ' + (n >= them ? sec(them) : 'racing')} />
        </div>
        {[you, them].map((t, i) => (
          <div className="reel-run" key={i}>
            <span>{i ? 'Ghost' : 'You'}</span>
            <div>
              {laneEvents(t).map((when, j) => (
                <b key={j} style={{ left: (when * 100) / 130 + '%' }} data-past={when <= n}>
                  {'CSCX'[j]}
                </b>
              ))}
              <i style={{ left: (n * 100) / 130 + '%' }} />
            </div>
          </div>
        ))}
      </div>
      <Range label="Frame" value={n} onChange={seek} max={130} />
      <Choices
        options={['1 frame ahead', 'Tie', '1 frame behind']}
        select={(k) => move(k - 1)}
        current={delta + 1}
        label="Your finish"
      />
      <Steps at={n} max={130} seek={seek} label="Next frame" />
    </Lab>
  );
}
