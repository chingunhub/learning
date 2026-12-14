import { useState } from 'react';
import { Lab, Matrix } from './Lab';
import { Chip, Choices, Range, Steps } from './LabWidgets';
import { figures } from './SpatialLabs';

function tunnel(depth: number, row: number, col: number, facing: number) {
  const cells = Array.from({ length: 4 }, (_, offset) => [
    row + (facing === 1 ? offset : facing === 0 ? 1 : 2),
    col + (facing === 1 ? 2 : offset),
  ]);
  const valid = cells.every(([y, x]) => y >= 0 && y < depth && x >= 0 && x < 10);
  const board = Array.from({ length: depth + 2 }, (_, r) => [
    ...(r === 0 || r > depth ? '##########' : '..........'),
  ]);
  for (const [y, x] of cells) {
    if (board[y + 1]?.[x]) board[y + 1][x] = board[y + 1][x] === '.' ? 'I' : '!';
  }
  return { row, col, valid, rows: board.map((r) => r.join('')) };
}
export function Tunnel() {
  const [depth, resize] = useState(2),
    [at, seek] = useState(0);
  const start = tunnel(depth, -1, 3, 0);
  const tries = [
    [0, 0],
    [0, -2],
    [0, 1],
    [1, -2],
    [-2, 1],
  ].map(([dy, dx]) => tunnel(depth, start.row + dy, start.col + dx, 1));
  const first = tries.findIndex((t) => t.valid);
  const mid = first < 0 ? tries[0] : tries[first];
  // The second 90 degrees fits in place for every successful first turn in this example.
  const two = first < 0 ? start : tunnel(depth, mid.row, mid.col, 2);
  const half = tunnel(depth, start.row, start.col, 2);
  const a = [start, mid, two][at],
    b = at === 0 ? start : half;
  const message = !at
    ? 'The I starts in the top row of a tunnel. Predict whether both routes land in the same place.'
    : first < 0
      ? at === 1
        ? 'The first quarter turn hits the roof. No kick can fit four vertical blocks into this gap.'
        : 'Both attempts to stand up fail. The half turn needs room only at its final destination. Try four rows.'
      : at === 1
        ? `Try ${first + 1} fits. The first turn kicked the box down and left. Where will the next turn start?`
        : 'Both pieces face down. The two separate turns also moved the box two columns left and one row down.';
  return (
    <Lab
      title="One turn or two?"
      result={message}
      reset={() => {
        seek(0);
        resize(2);
      }}
    >
      <Range label="Tunnel height" min={2} max={5} unit=" rows" value={depth} onChange={resize} />
      <div className="row-lab">
        <div>
          <strong>Two quarters</strong>
          <Matrix rows={a.rows} name="Quarter turns through the vertical position" size={28} />
          <span>{at === 1 && !mid.valid ? 'First test' : `Box (${a.row}, ${a.col})`}</span>
        </div>
        <div>
          <strong>One half</strong>
          <Matrix rows={b.rows} name="Direct half turn" size={28} />
          <span>
            Box ({b.row}, {b.col})
          </span>
        </div>
      </div>
      <Steps at={at} max={2} seek={seek} label={at ? 'Second press' : 'First press'} />
    </Lab>
  );
}

const locked = ['......', '......', '.J....', '.J....', 'ZZOOLL', 'SSOOLL'];
const paid = ['......', '......', '......', '......', '.J....', '.J....'];
export function Beat() {
  const [time, seek] = useState(100),
    [delay, tune] = useState(250);
  const done = time >= delay;
  return (
    <Lab
      title="Slow down the missing quarter second"
      reset={() => {
        seek(100);
        tune(250);
      }}
      result={
        done
          ? 'Rows have left the board. Pay once and hand over to the next piece. Scrub back to see what had to be remembered.'
          : `The O is already locked. Rows 4 and 5 are full. The old total stays visible for another ${delay - time} ms.`
      }
    >
      <div className="lab-pair">
        <Matrix
          name="A board just after an O locks"
          rows={done ? paid : locked}
          marked={done ? [] : [4, 5].flatMap((r) => Array.from({ length: 6 }, (_, c) => [r, c].join(',')))}
        />
        <div className="lab-options">
          <strong>{done ? 'Playing' : 'Clearing'}</strong>
          <code>rows = {done ? '[]' : '[4, 5]'}</code>
          <code>score = {done ? 350 : 100}</code>
          <span>Next piece {done ? 'in play' : 'waiting'}</span>
        </div>
      </div>
      <Range label="Time after lock" max={500} unit=" ms" value={time} onChange={seek} />
      <Range label="Flash length" max={500} min={50} unit=" ms" value={delay} step={50} onChange={tune} />
      <div className="lab-actions">
        <button className="btn small" onClick={() => seek(delay - 1)}>
          Last ms of flash
        </button>
        <button className="btn small" onClick={() => seek(delay)}>
          Resolve
        </button>
      </div>
    </Lab>
  );
}

const samples = [
  [
    { at: 35, key: 'X' },
    { at: 120, key: 'C' },
    { at: 180, key: 'Z' },
  ],
  [
    { at: 25, key: 'C' },
    { at: 110, key: 'Space' },
    { at: 271, key: 'A' },
  ],
  [
    { at: 90, key: 'Z' },
    { at: 140, key: 'X' },
    { at: 305, key: 'C' },
  ],
];
const turnByKey: Record<string, number> = { Z: -1, X: 1, A: 2 };
function pose(type: string, by: number) {
  let rows = figures[type];
  for (let i = 0; i < (by + 4) % 4; i++)
    rows = rows.map((_, r) =>
      rows
        .map((line) => line[r])
        .reverse()
        .join(''),
    );
  return rows;
}
export function Entry() {
  const [script, pick] = useState(0),
    [time, seek] = useState(150);
  const [listen, toggle] = useState(true);
  const keys = samples[script];
  const heard = keys.filter((e) => e.at <= time && listen);
  const hold = heard.some((e) => e.key === 'C');
  const turn = turnByKey[heard.filter((e) => e.key in turnByKey).at(-1)?.key ?? ''] ?? 0;
  const state = time < 250 ? 'Clearing' : time < 350 ? 'Entering' : 'Playing';
  const live = state === 'Playing';
  const piece = hold && live ? 'J' : 'T';
  const buffer = live ? { turn: 0, hold: false } : { turn, hold };
  const note = live
    ? !listen
      ? 'Without a buffer all three inputs were lost. The T is still upright.'
      : `${hold ? 'First swap the T for J. ' : ''}Rotate ${piece} by ${turn} quarter turns. The buffer is empty again.${script === 1 ? ' Space was ignored.' : ''}`
    : !listen
      ? 'Between pieces, all three taps fall on the floor. Try reading them into the buffer.'
      : `${state}. ${heard.length} key presses so far. C requests a hold. The newest turn replaces the older one. Drop is never queued.`;
  return (
    <Lab
      title="Catch a tap between pieces"
      result={note}
      reset={() => {
        pick(0);
        seek(150);
        toggle(true);
      }}
    >
      <Choices
        label="Key script"
        options={samples.map((list) => list.map((e) => e.key).join(' → '))}
        current={script}
        select={pick}
      />
      <div className="lab-pair">
        <div className="lab-options">
          <div className="entry-pieces">
            <div>
              Pocket
              <Chip piece={piece === 'J' ? 'T' : 'J'} />
            </div>
            <div>
              {time < 250 ? 'Next' : 'In play'}
              <Matrix name={`Piece ${piece}`} rows={pose(piece, live ? turn : 0)} size={24} />
            </div>
          </div>
          <label>
            <input type="checkbox" checked={listen} onChange={() => toggle(!listen)} />
            Buffer taps
          </label>
        </div>
        <div className="lab-options">
          <strong>{state}</strong>
          <code>hold = {String(buffer.hold)}</code>
          <code>turn = {buffer.turn}</code>
          <span>Right held since lock</span>
          <progress max={170} value={Math.min(170, time)} aria-label="Charge" />
          <span>{Math.min(170, time)} / 170 ms charged</span>
        </div>
      </div>
      <div className="entry-line">
        <div className="entry-phases">
          <span>Clear</span>
          <span>Entry</span>
        </div>
        {keys.map((e) => (
          <button
            key={e.at}
            aria-pressed={time >= e.at}
            onClick={() => seek(e.at)}
            style={{ left: e.at / 3.5 + '%' }}
            title={e.at + ' ms'}
          >
            {e.key}
          </button>
        ))}
        <i style={{ left: time / 3.5 + '%' }} />
      </div>
      <Range label="Time" max={350} value={time} onChange={seek} unit=" ms" />
      <div className="lab-actions">
        <button className="btn small" onClick={() => seek(249)}>
          Before spawn
        </button>
        <button className="btn small" onClick={() => seek(349)}>
          Before entry
        </button>
        <button className="btn primary small" onClick={() => seek(350)}>
          Enter play
        </button>
      </div>
    </Lab>
  );
}

const records = [
  '{"score":1250,"lines":8,"memo":"hi"}',
  '{"score":"1250","lines":8}',
  '{"lines":8,',
  'null',
  '{"score":0,"lines":-1}',
];
function inspect(text: string, blocked: boolean) {
  const empty = 'Return { score: 0, lines: 0 }.';
  if (blocked) return { at: 0, note: 'getItem threw before a character was read. ' + empty };
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    return { at: 1, note: 'Invalid JSON. ' + empty };
  }
  if (!value || typeof value !== 'object' || Array.isArray(value))
    return { at: 2, note: 'The text parsed, but this is not a record. ' + empty };
  for (const key of ['score', 'lines'])
    if (!Number.isInteger(value[key]) || value[key] < 0)
      return { at: 2, note: `${key} must be a whole number at least zero. ${empty}` };
  return {
    at: 3,
    note: `Return { score: ${value.score}, lines: ${value.lines} }. Drop any other properties.`,
  };
}
export function Store() {
  const [text, type] = useState(records[0]),
    [blocked, set] = useState(false);
  const { at, note } = inspect(text, blocked);
  return (
    <Lab
      title="Break a pretend save file"
      result={note}
      reset={() => {
        type(records[0]);
        set(false);
      }}
    >
      <Choices
        label="Example data"
        current={records.indexOf(text)}
        select={(i) => type(records[i])}
        options={['Extra field', 'String', 'Cut short', 'Null', 'Negative']}
      />
      <label>
        Simulated storage text
        <textarea
          className="lab-record"
          value={text}
          rows={2}
          spellCheck={false}
          maxLength={500}
          onChange={(e) => type(e.currentTarget.value)}
        />
      </label>
      <label>
        <input type="checkbox" checked={blocked} onChange={() => set(!blocked)} />
        The browser refuses storage
      </label>
      <div className="lab-stats">
        {['Read', 'Parse', 'Validate'].map((s, i) => (
          <span key={s}>
            {s}
            <b>{i < at ? 'OK' : i === at ? 'Failed' : 'Skipped'}</b>
          </span>
        ))}
      </div>
    </Lab>
  );
}
