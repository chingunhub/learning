import { useState } from 'react';
import { Lab, Matrix } from './Lab';
import { Chip, Choices, Steps, Range } from './LabWidgets';
import { Mascot } from '../components/Mascot';

const repeat = (line: string, n: number) => Array<string>(n).fill(line);
const blank = '..........';
const box = [blank, blank, blank, blank, '######....', '######....'];

export function Area() {
  const [grid, paint] = useState(box),
    [n, set] = useState(2);
  const cells = grid.join('').replaceAll('.', '').length;
  const occupied = grid.filter((row) => row !== blank).length;
  const total = cells + n * 4;
  const edit = (row: number, col: number) =>
    paint(
      grid.map((line, r) =>
        row !== r ? line : [...line].map((v, c) => (c !== col ? v : v === '.' ? '#' : '.')).join(''),
      ),
    );
  const cost = total / 10;
  return (
    <Lab
      title="Can all the blocks disappear?"
      reset={() => {
        paint(box);
        set(2);
      }}
      result={
        total % 10
          ? 'No. A whole number of rows would leave ' + (total % 10) + ' cells.'
          : cost < occupied
            ? 'No. You need to retire ' + occupied + ' occupied rows and can only pay for ' + cost + '.'
            : 'Maybe. The total fills ' + cost + ' rows. You still need a legal way to arrange the pieces.'
      }
    >
      <div className="lab-pair">
        <Matrix rows={grid} press={edit} size={29} name="Edit occupied cells" />
        <div className="lab-options">
          <div className="ar-receipt">
            <span>On the board</span>
            <b>{cells}</b>
          </div>
          <div className="ar-receipt">
            <span>Occupied rows</span>
            <b>{occupied}</b>
          </div>
          <div className="ar-receipt">
            <span>{n} × 4 cells added</span>
            <b>+{n * 4}</b>
          </div>
          <div className="ar-receipt">
            <span>{total} ÷ 10</span>
            <b>{cost} rows</b>
          </div>
          <div className="lab-actions">
            <button className="btn small" onClick={() => paint(repeat('#.........', 6))}>
              Scatter six
            </button>
            <button className="btn small" onClick={() => paint(repeat(blank, 6))}>
              Empty
            </button>
          </div>
        </div>
      </div>
      <Range label="Placements" min={1} max={10} value={n} onChange={set} />
    </Lab>
  );
}
export function Memo() {
  const [bits, set] = useState(9);
  const [paint, choose] = useState(0);
  const columns = Array.from({ length: 10 }, (_, i) => i);
  const row = columns.map((i) => (bits & (1 << i) ? 'ST'[paint] : '.')).join('');
  return (
    <Lab
      title="One bit for each block"
      reset={() => {
        set(9);
        choose(0);
      }}
      result={
        (columns
          .filter((i) => bits & (1 << i))
          .map((i) => 1 << i)
          .join(' + ') || 'No bits set') +
        ' = ' +
        bits +
        '. ' +
        (paint
          ? 'Paint changed. The mask stayed the same.'
          : 'Tap column 9. How much does that one square add?')
      }
    >
      <div className="binary-row">
        <div>
          {columns.map((i) => (
            <span key={i}>{i}</span>
          ))}
        </div>
        <Matrix
          rows={[row]}
          name="Select occupied columns"
          press={(_, c) => set(bits ^ (1 << c))}
          size={42}
        />
        <div>
          {columns.map((i) => (
            <span key={i}>{1 << i}</span>
          ))}
        </div>
      </div>
      <div className="ar-receipt">
        <span>Binary · column 9 first</span>
        <b className="mask-number">{bits.toString(2).padStart(10, '0')}</b>
      </div>
      <Choices options={['Pink', 'Blue']} current={paint} select={choose} />
    </Lab>
  );
}

type Turn = [type: string, hold: boolean, addresses: number[]];
// Captured witnesses from seeded boards 19 and 4. A row disappears as soon
// as the lock commits, so addresses on later turns are already shifted.
const grace: Turn[] = [
  ['J', false, [180, 190, 191, 192]],
  ['L', false, [185, 193, 194, 195]],
  ['Z', false, [165, 174, 175, 184]],
  ['S', false, [160, 170, 171, 181]],
  ['O', true, [172, 173, 182, 183]],
  ['I', false, [161, 162, 163, 164]],
];
const pco: Turn[] = [
  ['Z', true, [183, 184, 194, 195]],
  ['T', true, [176, 185, 186, 196]],
  ['S', true, [165, 166, 174, 175]],
  ['J', false, [187, 197, 198, 199]],
  ['O', false, [178, 179, 188, 189]],
  ['L', false, [167, 168, 169, 177]],
];
const last: Turn = ['T', false, [182, 183, 184, 193]];
const ace: Turn[] = [
  ...pco,
  ['I', true, [170, 171, 172, 173]],
  ['L', false, [182, 190, 191, 192]],
  ['O', true, [170, 171, 180, 181]],
  last,
];
const quick: Turn[] = [
  ...pco,
  ['I', true, [190, 191, 192, 193]],
  ['L', false, [182, 190, 191, 192]],
  ['O', true, [180, 181, 190, 191]],
  last,
];

function sample(turns: Turn[], count: number, clear = true) {
  let rows = repeat(blank, 4);
  for (let i = 0; i < count; i++) {
    const [letter, , cells] = turns[i];
    rows = rows.map((line, r) =>
      [...line].map((v, c) => (cells.includes(160 + r * 10 + c) ? letter : v)).join(''),
    );
    if (clear || i < count - 1) rows = rows.filter((row) => row.includes('.'));
    while (rows.length < 4) rows.unshift(blank);
  }
  return rows;
}

export function Opening() {
  const [at, seek] = useState(2),
    [bad, attempt] = useState(false);
  const answer = [
    'A J makes the left shelf.',
    'An L fills the other half of the shelf.',
    'A Z leans against the right edge.',
    'An S completes the opposite wall.',
    'The T has no marked cells. Put it in hold. The O fits between the two walls.',
    'The I bridges the top. The remaining box is four by four.',
  ];
  const step = (n: number) => {
    seek(n);
    attempt(false);
  };
  return (
    <Lab
      title="Build the Grace box"
      reset={() => step(0)}
      result={
        bad
          ? 'In a bag starting with O, a drop here has no shelf. Its bottom two cells land where the J and L should go.'
          : at === 6
            ? 'Six groups are complete. The T is waiting in the pocket. A finish is a separate search.'
            : answer[at]
      }
    >
      <div className="row-lab">
        <div>
          <Matrix rows={sample(grace, 6)} name="Target layout" size={27} />
          <span>Target</span>
        </div>
        <div>
          <Matrix
            rows={bad ? [blank, blank, '..OO......', '..OO......'] : sample(grace, at)}
            name="Current board"
            size={27}
          />
          <span>{bad ? 'Wrong shelf' : 'Built · ' + at + ' of 6'}</span>
        </div>
      </div>
      <div className="lab-actions">
        {(bad ? 'OJLZSTI' : 'JLZSTOI').split('').map((piece, i) => (
          <Chip key={piece} piece={piece} dim={(at > i && i !== 4) || (i > 4 && at >= i)} />
        ))}
      </div>
      <div className="lab-actions">
        <button
          className="btn small"
          type="button"
          onClick={() => {
            seek(0);
            attempt(!bad);
          }}
        >
          {bad ? 'Return to bag 19' : 'Try an O first'}
        </button>
      </div>
      {!bad && (
        <Steps
          at={at}
          max={6}
          seek={step}
          label={at === 4 ? 'Hold T · place O' : at < 6 ? 'Place ' + grace[at][0] : 'Done'}
        />
      )}
    </Lab>
  );
}
export function Specialist() {
  const [at, seek] = useState(7),
    [locked, commit] = useState(0);
  const notes = [
    'The same opening is still being built.',
    'The I can fill one line in two places. A proof for the next three pieces justifies playing it higher.',
    'See how the L uses the room below the first I. The short search has now cleared an extra row.',
    'The O creates the same final slot in both runs. Reaching it by luck was possible here.',
    'Both runs can play the final T. A low allowance can still get lucky. Try other bags in the drill.',
  ];
  return (
    <Lab
      title="A proof and a lucky guess"
      reset={() => {
        seek(7);
        commit(0);
      }}
      result={notes[Math.max(0, at - 6)]}
    >
      <Choices options={['Before rows leave', 'After clearing']} current={locked} select={commit} />
      <div className="row-lab">
        {[ace, quick].map((route, j) => (
          <div key={j}>
            <Matrix
              name={j ? 'One expansion per turn' : 'Forty-eight expansions per turn'}
              rows={sample(route, at, !!locked)}
              size={26}
            />
            <span>
              Budget {j ? 1 : 48} · <b>{at <= 6 ? 'Book' : at === 10 ? 'Clear' : j ? 'Limit' : 'Proof'}</b>
            </span>
          </div>
        ))}
      </div>
      <div className="lab-actions">
        <Mascot face="perfect" size={64} mood={at === 10 ? 'bliss' : 'focus'} />
        <span className="lab-count">
          {ace[at - 1][1] ? 'Hold, then place ' : 'Place '}
          {ace[at - 1][0]}
        </span>
      </div>
      <Range label="Turn" min={1} max={10} value={at} onChange={seek} />
    </Lab>
  );
}
