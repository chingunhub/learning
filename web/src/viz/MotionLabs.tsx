import { useContext, useEffect, useState } from 'react';
import { Choices, Range, Steps } from './LabWidgets';
import { Lab, LabReset, Matrix } from './Lab';
import { PIECE_COLORS } from './GridViz';

/** One short, seekable example. Only the Play control requests animation. */
export function Timeline({
  now,
  at,
  length,
  label = 'Time',
  rate = 1,
  step = 1,
}: {
  now: number;
  at: (value: number) => void;
  length: number;
  label?: string;
  rate?: number;
  step?: number;
}) {
  const take = useContext(LabReset);
  const [started, setTake] = useState<number | null>(null);
  const playing = started === take;
  const set = (run: boolean) => setTake(run ? take : null);
  useEffect(() => {
    if (!playing) return;
    let elapsed = now,
      last = performance.now(),
      frame = 0;
    function tick(ms: number) {
      elapsed += Math.min(60, Math.max(0, ms - last)) * rate;
      last = ms;
      at(Math.min(length, Math.round(elapsed / step) * step));
      if (elapsed < length) frame = requestAnimationFrame(tick);
      else set(false);
    }
    function stop() {
      if (document.hidden) set(false);
    }
    document.addEventListener('visibilitychange', stop);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', stop);
    };
  }, [playing, rate, length, step, at]);
  return (
    <div className="lab-time">
      <button
        type="button"
        className="btn small"
        onClick={() => {
          if (!playing && now >= length) at(0);
          set(!playing);
        }}
      >
        {playing ? 'Pause' : rate === 1 ? 'Play' : rate === 0.25 ? 'Play ¼×' : 'Play ½×'}
      </button>
      <Range
        label={label}
        value={now}
        min={0}
        max={length}
        step={step}
        unit=" ms"
        onChange={(v) => {
          set(false);
          at(v);
        }}
      />
    </div>
  );
}
export function Print() {
  const [i, seek] = useState(0),
    [alias, set] = useState(0);
  const original = ['......', '..J...', 'JJJOOI', 'ZZLOOI'];
  const removed = ['......', '......', '......', '..J...'];
  const neutral = ['......', '......'];
  const memory =
    i === 0 ? neutral : i === 1 ? original.slice(2) : alias ? removed.slice(2) : original.slice(2);
  const result = [
    'Two bottom rows are about to disappear. No snapshot exists yet.',
    alias
      ? 'These addresses will be looked up again on the next draw.'
      : 'Twelve records now carry their own colour, column and row.',
    alias
      ? 'The same addresses now contain empty space and one blue cell. The full rows are gone.'
      : 'The game can remove the lines. The twelve original colours are still available for drawing.',
  ][i];
  return (
    <Lab
      title="The last picture of a row"
      reset={() => {
        set(0);
        seek(0);
      }}
      result={result}
    >
      <Choices options={['Copy the colours', 'Remember addresses']} current={alias} select={set} />
      <div className="row-lab">
        <div>
          <Matrix rows={i === 2 ? removed : original} name="Live board" size={29} />
          <span>Game grid</span>
        </div>
        <div>
          <Matrix rows={memory} name="Snapshot of both rows" size={29} />
          <span>Picture · {memory.join('').replaceAll('.', '').length} colours</span>
        </div>
      </div>
      <Steps at={i} max={2} seek={seek} label={['Capture', 'Remove rows', 'Finished'][i]} />
    </Lab>
  );
}

export function Latency() {
  const [at, choose] = useState(95),
    [now, seek] = useState(150);
  const status = (delay: number) =>
    now < at ? 'Waiting for ←' : at < delay ? 'Left missed' : 'Left accepted';
  function demo(delay: number) {
    const ready = now >= delay;
    const went = ready && at >= delay && now >= at;
    return (
      <div>
        <svg role="img" aria-label={status(delay)} viewBox="0 0 264 175" className="motion-panel">
          <rect width="264" height="175" fill="#111932" rx={10} />
          {Array.from({ length: 6 }, (_, i) => (
            <path key={i} d={'M' + (32 + i * 33) + ' 13v110'} stroke="#233150" />
          ))}
          {ready && (
            <g transform={went ? 'translate(-33 0)' : ''}>
              {[
                [0, 0],
                [-1, 1],
                [0, 1],
                [1, 1],
              ].map(([x, y], i) => (
                <rect key={i} x={101 + 33 * x} y={12 + 33 * y} rx="5" width={31} height={31} fill="#c590f7" />
              ))}
            </g>
          )}
          {Array.from({ length: 6 }, (_, i) => (
            <rect
              key={i}
              x={34 + i * 33}
              y={97}
              rx="4"
              width="30"
              height="24"
              opacity={Math.max(0, 1 - now / 250)}
              fill="#9aeef0"
            />
          ))}
          <rect x={17} y={143} height={8} rx="4" width={230} fill="#74e2d3" />
          <rect x={17} y={143} height={8} rx="4" width={(230 * delay) / 500} fill="#b4666c" />
          <path d={'M' + (17 + at * 0.46) + ' 137v21'} stroke="#ffd361" strokeWidth={3} />
          <circle cx={17 + now * 0.46} cy={147} r={5} fill="white" stroke="#000" />
        </svg>
        <span>
          {delay ? '350 ms wait' : 'Immediate'} · <b>{status(delay)}</b>
        </span>
      </div>
    );
  }
  return (
    <Lab
      title="Try one tap during a clear"
      reset={() => {
        choose(95);
        seek(150);
      }}
      result={
        now < at
          ? 'The clock has not reached the gold mark yet.'
          : at < 350
            ? 'Only the right board accepted this tap. The clear picture still has its own 250 ms clock.'
            : 'Both versions were ready by the time Left arrived.'
      }
    >
      <div className="row-lab">
        {demo(350)}
        {demo(0)}
      </div>
      <Range label="Tap Left" max={500} value={at} onChange={choose} unit=" ms" />
      <Timeline length={500} now={now} at={seek} rate={0.25} />
    </Lab>
  );
}
export function Lift() {
  const [stack, pile] = useState(0),
    [tryRow, retry] = useState(0);
  const grid = [
    ['.......', '...J...', '..JJ...', '.JJJT..'],
    ['...L...', '..LL...', '...J...', '..JJJ..'],
    ['.......', '.......', '..JJ...', '.JJJT..'],
  ][stack];
  const hits = (shift: number) =>
    [0, -1, 1].some((x) => grid[1 - shift][3 + x] !== '.') || (!shift && grid[0][3] !== '.');
  const mayLift = hits(0) && tryRow === 1;
  const shift = mayLift ? 1 : 0;
  const overlap = hits(shift);
  const rows = ['.......', ...grid].map((line, y) =>
    [...line]
      .map((value, x) => {
        const t = (y === 1 - shift && x === 3) || (y === 2 - shift && Math.abs(3 - x) < 2);
        return t ? (value === '.' ? 'T' : '!') : value;
      })
      .join(''),
  );
  return (
    <Lab
      title="Where does the rescue stop?"
      reset={() => {
        pile(0);
        retry(0);
      }}
      result={
        overlap
          ? shift
            ? 'Another overlap. Stop after this single retry.'
            : 'Blocked on normal spawn. What can the engine try once?'
          : shift
            ? 'Three cells are visible and none overlap. The player can slide the T.'
            : 'Normal spawn fits. Raising it would change a legal spawn.'
      }
    >
      <div className="lab-pair">
        <div className="vault-ceiling">
          <Matrix rows={rows} name="Spawn test including the hidden row" size={32} />
        </div>
        <div className="lab-options">
          <span>The row above the dashed line is hidden during play.</span>
          <Choices options={['Peak', 'Blocked', 'Roomy']} current={stack} select={pile} />
          <Choices options={['Normal', 'Try rescue']} current={tryRow} select={retry} />
        </div>
      </div>
    </Lab>
  );
}
export function Impact() {
  const [age, seek] = useState(40),
    [distance, fall] = useState(15),
    [still, mute] = useState(false);
  const amplitude = 2 + 6 * Math.min(distance / 16, 1);
  const shift = (ms: number) =>
    still || ms >= 400 ? 0 : amplitude * Math.exp(-ms / 95) * Math.sin((ms * Math.PI) / 100);
  return (
    <Lab
      title="A moving frame and a fixed grid"
      reset={() => {
        seek(40);
        fall(15);
        mute(false);
      }}
      result={`The board is ${Math.abs(shift(age)).toFixed(2)} px ${shift(age) < 0 ? 'above' : shift(age) === 0 ? 'from' : 'below'} its resting place. The grid addresses stay the same.`}
    >
      <svg
        className="motion-panel"
        role="img"
        aria-label="Impact response curve and a board moving with it"
        viewBox="0 0 526 183"
      >
        <rect width="526" height="183" rx="12" fill="#111932" />
        <path d="M9 159H166 M188 92H503" stroke="#8e9ebc" strokeDasharray="5 4" />
        <g transform={'translate(0 ' + shift(age) * 2 + ')'}>
          <rect x="21" y="13" width="138" height="146" fill="none" stroke="#8ea6d8" strokeWidth="2" rx="7" />
          {['....I.', '....I.', 'JOO.I.', 'JOO.I.', 'JJTTTL', 'LLZTLL'].map((line, r) =>
            [...line].map(
              (v, c) =>
                v !== '.' && (
                  <rect
                    key={r + ',' + c}
                    x={25 + c * 22}
                    y={21 + r * 22}
                    width="21"
                    height="21"
                    rx="3"
                    fill={PIECE_COLORS[v]}
                  />
                ),
            ),
          )}
        </g>
        <text x="191" y="30" fill="#98abc9" fontSize="13">
          Offset · px
        </text>
        <text x="503" y="159" fill="#98abc9" textAnchor="end" fontSize="13">
          400 ms
        </text>
        <polyline
          fill="none"
          stroke="#70dac8"
          strokeWidth="2"
          points={Array.from({ length: 201 }, (_, i) =>
            [188 + i * 1.575, 92 + shift(i * 2) * 12].join(','),
          ).join(' ')}
        />
        <path d={'M' + (188 + age * 0.7875) + ' 40V147'} stroke="white" opacity=".4" />
        <circle cx={188 + age * 0.7875} cy={92 + shift(age) * 12} r={5} fill="#ffcb70" />
      </svg>
      <Range label="Drop" max={22} value={distance} onChange={fall} unit=" rows" />
      <Timeline length={400} now={age} at={seek} rate={0.25} label="Age" />
      <label className="lab-check">
        <input type="checkbox" checked={still} onChange={(e) => mute(e.target.checked)} /> Still mode
      </label>
    </Lab>
  );
}
