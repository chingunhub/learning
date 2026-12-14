import { useState } from 'react';
import { Lab, Matrix } from './Lab';
import { Choices, Steps, Range, Chip } from './LabWidgets';
import { Mascot } from '../components/Mascot';

// Row * 10 + column. The illustrated locks use the same inputs as the course
// fixtures, including a zero-distance drop and the late counter-clockwise kick.
function closeUp(bottom: string[], pieces: Record<string, number[]>, rows = 6) {
  const board = Array.from({ length: rows }, (_, r) => [
    ...(bottom[bottom.length - rows + r] ?? '..........'),
  ]);
  for (const [letter, cells] of Object.entries(pieces))
    for (const n of cells) {
      const row = Math.floor(n / 10) + rows - 20;
      if (board[row]) board[row][n % 10] = letter;
    }
  return board.map((l) => l.join(''));
}
const pocket = ['###..#####', '####.#####'];
const filled = [173, 183, 184, 194];
export function Evidence() {
  const [i, seek] = useState(0),
    [vote, choose] = useState(-1);
  const a = closeUp(pocket, {
    S: [[154, 155, 163, 164], [153, 154, 162, 163], [153, 163, 164, 174], filled][i],
  });
  const b = closeUp(pocket, { S: [[154, 155, 163, 164], [174, 175, 183, 184], filled, filled][i] });
  return (
    <Lab
      title="Which S earns the spin?"
      reset={() => {
        seek(0);
        choose(-1);
      }}
      result={
        i === 3
          ? (vote === 1 ? 'Yes. ' : '') +
            'B earns a mini. Both cover the same squares. The last movement in A was a fall. B kicked left, then dropped zero rows.'
          : [
              'Both pieces have fallen to row 15. Look at the open roof.',
              'One slides left. The other keeps falling. What can the turn do now?',
              'A rotates in the air. B needs a kick to fit. What will a hard drop do to each claim?',
            ][i]
      }
    >
      <div className="row-lab">
        {[a, b].map((m, index) => (
          <div key={index}>
            <Matrix size={28} rows={m} name={'Route ' + (index ? 'B' : 'A')} />
            <span>
              {index ? 'B' : 'A'} ·{' '}
              <b>
                {
                  [
                    ['Start', 'Left', 'Turn', 'Fall 2'],
                    ['Start', 'Down 2', 'Turn + kick', 'Drop 0'],
                  ][index][i]
                }
              </b>
            </span>
          </div>
        ))}
      </div>
      <Choices
        label="Predict the spin"
        options={['A', 'B', 'Both', 'Neither']}
        current={vote}
        select={choose}
      />
      <Steps at={i} max={3} seek={seek} label={i === 2 ? 'Drop both' : 'Next input'} />
    </Lab>
  );
}
export function Arrivals() {
  const [key, select] = useState(0),
    [i, set] = useState(2);
  const ways = ['Fall', 'Kick', 'Another kick'];
  const status = ways
    .slice(0, i)
    .map((_, n) =>
      n === 0 ? 'Queue · report' : key === 0 ? 'Skip both' : n === 1 ? 'Report mini' : 'Already reported',
    );
  return (
    <Lab
      title="Two sets and a queue"
      reset={() => {
        select(0);
        set(2);
      }}
      result={
        i === 0
          ? 'Neither set has a record.'
          : i === 1
            ? 'The first visit is queued. It can also report a plain lock.'
            : key === 0
              ? 'The first visit hides the mini. Count the distinct rewards in the output.'
              : 'Two outcomes. Just one pose to expand. A third route with the same reward adds nothing.'
      }
    >
      <Choices options={['Skip visited', 'Separate decisions']} current={key} select={select} />
      <div className="lab-pair">
        <div className="ar-mini">
          <Matrix
            rows={closeUp(pocket, { S: filled }, 4)}
            name="A grounded S in the same pose for all arrivals"
            size={23}
          />
          <span>Pose 17, 2, 1</span>
        </div>
        <div className="lab-options">
          {ways.map((w, n) => (
            <div key={w} className="ar-receipt">
              <span>{w}</span>
              <b>{status[n] ?? '—'}</b>
            </div>
          ))}
        </div>
      </div>
      <div className="lab-stats">
        <span>
          Arrivals<b>{i}</b>
        </span>
        <span>
          Queued<b>{i ? 1 : 0}</b>
        </span>
        <span>
          Locks<b>{Math.min(i, key + 1)}</b>
        </span>
      </div>
      <Steps at={i} max={3} seek={set} label="Visit" />
    </Lab>
  );
}

export function Offers() {
  const [index, mode] = useState(0),
    [held, change] = useState(1),
    [at, seek] = useState(0);
  const swap = index === 1 && at > 0;
  const pocket = held ? 'T' : '';
  const queue = held ? 'SIL' : 'TSI';
  const current = swap ? pocket || queue[0] : 'O';
  const rest = swap && !held ? queue.slice(1) : queue;
  const seen = at === 2 ? rest.slice(1) : rest;
  return (
    <Lab
      title="Spend the right letter"
      reset={() => {
        mode(0);
        change(1);
        seek(0);
      }}
      result={
        at === 0
          ? 'One active O and three visible letters. Predict the next active piece after a lock.'
          : at === 1
            ? swap
              ? held
                ? 'The T came from the pocket. All three letters are still waiting.'
                : 'The pocket was empty. The T came from the visible queue.'
              : 'O stays in play. The pocket is untouched.'
            : `Played ${current}. Now ${rest[0]} is active, hold contains ${swap ? 'O' : pocket || 'nothing'} and ${seen} remain. Hold is available again.`
      }
    >
      <Choices options={['Keep', 'Hold']} current={index} select={mode} />
      <div className="ar-pockets">
        <div>
          <span>Hold</span>
          <Chip piece={swap ? 'O' : pocket} />
        </div>
        <div>
          <span>Active</span>
          <Chip piece={at === 2 ? rest[0] : current} />
        </div>
        <div>
          <span>Queue</span>
          <div>
            {[...seen].map((p) => (
              <Chip key={p} piece={p} />
            ))}
          </div>
        </div>
      </div>
      <label className="lab-check">
        <input type="checkbox" checked={!!held} onChange={(e) => change(Number(e.target.checked))} /> Start
        with a T in hold
      </label>
      <Steps at={at} max={2} seek={seek} label={at === 0 ? 'Choose' : 'Lock and spawn'} />
    </Lab>
  );
}

export function Master() {
  const [tallest, stack] = useState(12),
    [chain, charge] = useState(4);
  const excess = Math.max(0, tallest - 12);
  // A single isolated peak is one unit higher and two units rougher per new cell.
  const attack = 41.5 - 1.25 * (tallest - 12) - 4 * excess ** 2;
  const defense = 8 - 2 * Math.min(chain, 6);
  return (
    <Lab
      title="What would you risk for a spin?"
      reset={() => {
        stack(12);
        charge(4);
      }}
      result={`Master chooses ${attack >= defense ? 'the spin' : 'the safe clear'}. Danger costs ${4 * excess ** 2} on the spin. The ordinary clear gives up ${2 * Math.min(chain, 6)} for the chain.`}
    >
      <div className="ar-compare">
        <Mascot face="master" mood={attack >= defense ? 'smug' : 'stun'} size={95} />
        <div>
          {['Attack', 'Dig'].map((label, i) => {
            const score = [attack, defense][i];
            return (
              <div key={label}>
                <span>{label}</span>
                <div className="ar-axis">
                  <span
                    style={{
                      left: 50 + Math.min(0, score) * 0.63 + '%',
                      width: Math.abs(score) * 0.63 + '%',
                      background: score < 0 ? '#de597a' : '#43bba8',
                    }}
                  />
                </div>
                <b>{score.toFixed(2)}</b>
              </div>
            );
          })}
        </div>
      </div>
      <Range label="Peak after spin" min={11} max={17} value={tallest} onChange={stack} unit=" cells" />
      <Range label="Chain" min={0} max={14} value={chain} onChange={charge} />
      <span className="lab-count">
        Toy grades start at 41.5 and 8. Each extra cell on the isolated peak adds one height and two
        bumpiness.
      </span>
    </Lab>
  );
}
const shaft = ['####.#####', '###..#####', '####.#####'];
const gap = ['###...####', '####.#####'];
export function Overhang() {
  const [position, set] = useState(0),
    [at, seek] = useState(1);
  const triple = !position;
  const base = triple ? shaft : gap;
  const cap = triple ? [154, 155, 165, 166] : [161, 171, 172, 173];
  const active = triple
    ? [
        [142, 151, 152, 153],
        [152, 161, 162, 163],
        [153, 162, 163, 164],
        [174, 183, 184, 194],
      ]
    : [
        [154, 164, 165, 174],
        [164, 174, 175, 184],
        [174, 184, 185, 194],
        [183, 184, 185, 194],
      ];
  const board =
    at === 6
      ? closeUp([], { [triple ? 'Z' : 'J']: cap.map((n) => n + (triple ? 30 : 20)) }, 7)
      : closeUp(base, { [triple ? 'Z' : 'J']: at ? cap : [], T: active[at - 2] ?? [] }, 7);
  return (
    <Lab
      title="Make the place you want to land"
      reset={() => {
        set(0);
        seek(1);
      }}
      result={
        [
          'The shape fits on paper. It still needs a roof to earn a full spin.',
          triple
            ? 'The Z covers the shaft. A vertical piece can no longer drop straight through.'
            : 'The lip of the J covers a gap on the left.',
          'The T approaches the edge. Focus on the four empty squares below it.',
          'One more soft drop. The last turn has to happen at the right height.',
          triple
            ? 'Slide right under the lip. What happens on a counter-clockwise turn?'
            : 'Turn clockwise once the long side is resting on the floor.',
          triple
            ? 'The turn moves the box two rows down and one column right. It clears three.'
            : 'No kick needed. The T is sealed on both sides and above. It clears two.',
          'Only the roof remains. Value the resulting board before committing to the setup.',
        ][at]
      }
    >
      <Choices options={['Triple', 'Double']} current={position} select={set} />
      <div className="lab-pair">
        <Matrix name="Last seven rows of the setup" rows={board} size={28} />
        <div className="lab-options">
          {[
            'Open slot',
            triple ? 'Cap with Z' : 'Cap with J',
            'Approach',
            'Down',
            triple ? 'Right' : 'Down',
            triple ? 'Turn left' : 'Turn right',
            'Lock',
          ].map((text, i) => (
            <button key={i} className="ar-frame" onClick={() => seek(i)} aria-pressed={i === at}>
              <span>{i}</span> {text}
            </button>
          ))}
        </div>
      </div>
      <Steps at={at} max={6} seek={seek} label="Next frame" />
    </Lab>
  );
}
