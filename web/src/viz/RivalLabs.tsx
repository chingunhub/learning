import { useState } from 'react';
import { Lab, Matrix } from './Lab';
import { Range, Choices, Steps, Chip } from './LabWidgets';
import { Mascot, cast } from '../components/Mascot';
import type { Face } from '../art/avatars.js';

const faces: Face[] = ['master', 'perfect', 'wide', 'speed', 'counter', 'stacker', 'adaptive'];
const empty = '..........';
const pad = (rows: string[], n = 6) => [...Array<string>(n - rows.length).fill(empty), ...rows];

// Locking and turning poses from a seed 2 replay. The last frame has already
// lost two rows. Do not fade the cells in place after the clear.
const target = ['L..ZZ.S...', 'L...ZZSSOO', 'LL.IIIISOO'];
const roofFrames = [
  ['...IIII...'],
  ['...ZZ.....', '....ZZ....', '...IIII...'],
  ['...ZZ.S...', '....ZZSS..', '...IIIIS..'],
  ['L..ZZ.S...', 'L...ZZSS..', 'LL.IIIIS..'],
  target,
  ['..T.......', '..TT......', 'L.TZZ.S...', ...target.slice(1)],
  ['.T........', '.TT.......', 'LT.ZZ.S...', ...target.slice(1)],
  ['.T........', 'LTTZZ.S...', 'LT..ZZSSOO', target[2]],
  [target[0], 'LTTTZZSSOO', 'LLTIIIISOO'],
  [target[0]],
];
const explanation = [
  'The I is the shelf. It leaves three empty cells at each end.',
  'Z rests on I. Its left edge will become a ceiling.',
  'S leaves room for O on the right.',
  'T is early. Put it in hold and use L for the left edge.',
  'O completes the blueprint. Can you see how the T will enter?',
  'Swap J for T. The first turn kicks the T to the side of the roof.',
  'Slide left. The first turn no longer counts as the last input.',
  'Down one. Predict which four squares the next kick will fill.',
  'Turn clockwise. The kick tucks the arm under Z. Lock without moving down.',
  'Two rows gone. This is the first spin double in this run.',
];
export function Roof() {
  const [at, seek] = useState(4);
  const hold = at < 3 ? '' : at < 5 ? 'T' : 'J';
  return (
    <Lab title="Build the roof, then turn under it" reset={() => seek(0)} result={explanation[at]}>
      <div className="lab-pair">
        <Matrix rows={pad(roofFrames[at])} name={'Master opening. ' + explanation[at]} size={27} />
        <div className="lab-options">
          <div className="ar-receipt">
            <span>Hold</span>
            {hold ? <Chip piece={hold} /> : <b>Empty</b>}
          </div>
          <div className="ar-receipt">
            <span>Last action</span>
            <b>{['I', 'Z', 'S', 'Hold, L', 'O', 'Hold, turn', 'Left', 'Down', 'Turn', 'Lock'][at]}</b>
          </div>
          <button className="btn small" onClick={() => seek(4)}>
            Jump to roof
          </button>
        </div>
      </div>
      <Steps
        at={at}
        max={9}
        seek={seek}
        label={
          [
            'Add Z',
            'Add S',
            'Hold T',
            'Add O',
            'Bring T back',
            'Slide',
            'Descend',
            'Kick',
            'Clear both',
            'Done',
          ][at]
        }
      />
    </Lab>
  );
}

type Intent = { style: Face; age: number };
export function Adaptive() {
  const [plan, commit] = useState<Intent>({ style: 'wide', age: 2 });
  const [state, set] = useState(0),
    [incoming, send] = useState(0);
  const threat = incoming + 11 >= 15;
  const style: Face =
    state === 2
      ? 'perfect'
      : threat
        ? 'counter'
        : state === 1
          ? 'master'
          : plan.age < 4
            ? plan.style
            : 'speed';
  const why =
    state === 2
      ? 'An immediate perfect clear wins first.'
      : threat
        ? 'The projected peak reaches 15. Change plans now.'
        : state === 1
          ? 'The T can spin for points now.'
          : plan.age < 4
            ? 'A shaft alone does not interrupt a new plan.'
            : 'A steady shaft is ready for Speed Demon.';
  const age = style === plan.style ? plan.age + 1 : 1;
  return (
    <Lab
      title="Advise, then commit"
      reset={() => {
        commit({ style: 'wide', age: 2 });
        set(0);
        send(0);
      }}
      result={'Next up, ' + cast[style].name + '. ' + why + ' Committing will set its age to ' + age + '.'}
    >
      <Choices current={state} options={['6–3 shaft', 'T-spin', 'Perfect clear']} select={set} />
      <div className="rival-handoff">
        <div>
          <Mascot face={plan.style} size={78} />
          <b>{cast[plan.style].name}</b>
          <span>{plan.age} committed</span>
        </div>
        <span aria-hidden>→</span>
        <div>
          <Mascot face={style} size={78} mood={style !== plan.style ? 'hype' : 'focus'} />
          <b>{cast[style].name}</b>
          <span>Proposal</span>
        </div>
      </div>
      <Range label="Incoming" max={8} value={incoming} onChange={send} />
      <span className="lab-count">
        Compare signals at a peak of 11. The board stays fixed between decisions.
      </span>
      <div className="lab-actions">
        <button className="btn primary small" onClick={() => commit({ age, style })}>
          Commit decision
        </button>
      </div>
    </Lab>
  );
}

export function Skyline() {
  const [height, stack] = useState(6);
  const [moves, set] = useState(0);
  const first = 20 - height,
    stop = moves ? 0 : Math.max(first - 5, 0);
  return (
    <Lab
      title="Where can the full search begin?"
      reset={() => {
        stack(6);
        set(0);
      }}
      result={
        !stop
          ? moves
            ? 'Already turned. Pay for the full search from the present pose.'
            : 'Five or fewer empty rows. Stick to the original search.'
          : 'Prefix the route with ' +
            stop +
            ' down ' +
            (stop === 1 ? 'input' : 'inputs') +
            '. Check every landing from row ' +
            stop +
            ' onward.'
      }
    >
      <div className="lab-pair">
        <div className="rival-sky">
          <svg
            role="img"
            aria-label={stop + ' skipped rows above ' + height + ' filled rows'}
            viewBox="0 0 147 244"
          >
            <rect width="120" height="240" rx="4" y="2" fill="#13182b" />
            {Array.from({ length: 20 }, (_, i) => (
              <g key={i} transform={'translate(0,' + (i * 12 + 2) + ')'}>
                {Array.from({ length: 10 }, (_, x) => {
                  const solid = i >= first && x !== 6;
                  const active = i === stop && (moves ? x === 5 : x > 2 && x < 7);
                  return (
                    <rect
                      key={x}
                      x={x * 12 + 1}
                      y="1"
                      width="10"
                      height="10"
                      rx="2"
                      fill={active ? '#f2a65a' : solid ? '#8590b1' : i < stop ? '#20253a' : '#22565b'}
                    />
                  );
                })}
                <text x="126" y="10" fontSize="10" fill="var(--text-dim)">
                  {i === stop || i === first ? i : ''}
                </text>
              </g>
            ))}
            {stop > 1 && (
              <path
                d={'M60,6v' + (stop * 12 - 10) + 'm-4,-4l4,4l4,-4'}
                stroke="#b8cde7"
                strokeWidth="1.6"
                strokeLinecap="round"
                fill="none"
              />
            )}
            {moves === 1 && (
              <g>
                {[1, 2, 3].map((i) => (
                  <rect key={i} x="61" y={3 + i * 12} width="10" height="10" rx="2" fill="#f2a65a" />
                ))}
              </g>
            )}
          </svg>
        </div>
        <div className="lab-options">
          <Range label="Stack" max={16} value={height} onChange={stack} />
          <Choices options={['Spawn', 'Turned']} current={moves} select={set} />
          <div className="ar-receipt">
            <span>First obstacle</span>
            <b>{height ? first : 'Floor · 20'}</b>
          </div>
          <div className="ar-receipt">
            <span>Rows skipped</span>
            <b>{stop}</b>
          </div>
        </div>
      </div>
      <span className="lab-count">Orange marks the start of the search. Teal is the region to explore.</span>
    </Lab>
  );
}

export function Chooser() {
  const [scene, set] = useState(0),
    [bot, pick] = useState(0);
  const face = faces[bot],
    active = face === 'adaptive' ? (scene === 1 ? 'master' : 'perfect') : face;
  const wide = active === 'wide',
    master = active === 'master',
    speed = active === 'speed';
  const first = wide ? 5 : master ? 3 : 0;
  const record =
    scene === 0
      ? ['.'.repeat(first) + 'IIII' + '.'.repeat(6 - first)]
      : scene === 1
        ? wide
          ? ['....#T....', '....TTT...', '####.#####', '###..#####', '####.#####']
          : ['....#.....', empty, '####T#####', '###TT#####', '####T#####']
        : wide
          ? ['....OO....', '....OO....', '######....', '######....']
          : Array<string>(2).fill(speed ? '######.OO.' : '######OO..');
  const decision =
    scene === 0
      ? master
        ? 'A shelf for the roof.'
        : wide
          ? 'A very different start for a wall.'
          : 'The I hugs the left edge.'
      : scene === 1
        ? wide
          ? 'A blind spot. The wall builder covers the triple. What exception would you add?'
          : 'Swaps in T and turns it for a full triple.'
        : wide
          ? 'Protects an empty lane. The second O alone cannot finish.'
          : speed
            ? 'Preserves column 6. Look at the two separated gaps.'
            : 'The other O can finish the board in one move.';
  return (
    <Lab
      title="Replay a first decision"
      reset={() => {
        pick(0);
        set(0);
      }}
      result={cast[face].name + ' · ' + decision}
    >
      <Choices options={['Opening I', 'Held T', 'Two squares']} current={scene} select={set} />
      <div className="lab-pair">
        <Matrix name="Placement at lock, before removing complete rows" rows={pad(record)} size={30} />
        <div className="lab-options">
          <div className="ar-receipt">
            <span>Active</span>
            <Chip piece={['I', 'O', 'O'][scene]} />
          </div>
          <div className="ar-receipt">
            <span>{scene === 1 ? 'Hold' : 'Next'}</span>
            <Chip piece={['Z', 'T', 'O'][scene]} />
          </div>
          <div className="ar-receipt">
            <span>Policy</span>
            <b>{cast[active].name}</b>
          </div>
        </div>
      </div>
      <div className="rival-choices">
        {faces.map((f, i) => (
          <button type="button" key={f} onClick={() => pick(i)} aria-pressed={i === bot}>
            <Mascot size={42} face={f} still={i !== bot} mood={i === bot ? 'smug' : 'idle'} />
            {cast[f].name}
          </button>
        ))}
      </div>
    </Lab>
  );
}

// Recorded with the reference decision functions. Each player receives 36
// turns. These snapshots also make the lesson usable on a low-power phone.
const runs = [
  [
    [7256, 13, 11, 0, 0, 4, 3],
    [6163, 11, 5, 0, 1, 2, 2],
    [6954, 12, 1, 0, 0, 1, 12],
    [2846, 8, 0, 2, 0, 2, 1],
    [7256, 13, 11, 0, 0, 4, 3],
    [1744, 5, 0, 1, 0, 1, 1],
    [4909, 8, 3, 0, 1, 2, 2],
  ],
  [
    [6578, 13, 8, 0, 0, 4, 3],
    [6427, 13, 9, 0, 0, 7, 2],
    [4104, 10, 1, 0, 0, 1, 9],
    [852, 1, 0, 0, 0, 0, 1],
    [6748, 13, 9, 0, 0, 7, 2],
    [2944, 9, 0, 2, 0, 2, 1],
    [5640, 12, 5, 1, 0, 4, 2],
  ],
  [
    [6905, 13, 10, 0, 0, 4, 2],
    [6090, 11, 10, 0, 0, 8, 3],
    [2762, 10, 0, 0, 0, 0, 6],
    [1612, 6, 0, 0, 0, 0, 3],
    [6905, 13, 10, 0, 0, 4, 2],
    [2474, 9, 0, 1, 0, 1, 2],
    [3080, 6, 3, 0, 0, 2, 1],
  ],
];
const metrics = ['Points', 'Lines', 'Spins', 'Quads', 'Perfects', 'B2B', 'Combo'];
export function Contest() {
  const [round, set] = useState(0),
    [metric, sort] = useState(0);
  const values = runs[round]
    .map((n, i) => ({ face: faces[i], score: n[0], lines: n[1], value: n[metric] }))
    .sort((a, b) => b.value - a.value || b.score - a.score || b.lines - a.lines);
  const max = values[0].value;
  const leaders = values.filter((row) => row.value === max);
  const result = !max
    ? 'Nobody earned this one. Try a different seed.'
    : leaders.map((row) => cast[row.face].name).join(' and ') +
      (leaders.length === 1 ? ' leads' : ' share the lead') +
      ' on ' +
      metrics[metric].toLowerCase() +
      ' with ' +
      max +
      '.' +
      (leaders.length > 1 ? ' Points and then lines break ties in the drill.' : '');
  return (
    <Lab
      title="One race, seven finish lines"
      reset={() => {
        set(0);
        sort(0);
      }}
      result={result}
    >
      <Choices options={['Seed 4', 'Seed 11', 'Seed 57']} current={round} select={set} />
      <div className="race-chart" aria-label={'36 turns, ranked by ' + metrics[metric]}>
        {values.map(({ face, value }, i) => (
          <div key={face}>
            <Mascot face={face} size={34} still={!!i} mood={!i && max ? 'win' : 'idle'} />
            <span>{cast[face].name}</span>
            <span className="race-track">
              <i style={{ width: (100 * value) / (max || 1) + '%', backgroundColor: cast[face].color }} />
            </span>
            <b>{value}</b>
          </div>
        ))}
      </div>
      <Choices options={metrics} current={metric} select={sort} label="Compare 36 placements" />
    </Lab>
  );
}
