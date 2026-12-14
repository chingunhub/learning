import { useState } from 'react';
import { Lab, Matrix } from './Lab';
import { Range, Choices } from './LabWidgets';
import { Mascot } from '../components/Mascot';

export function Coach() {
  const [room, space] = useState(5),
    [cost, risk] = useState(2),
    [streak, make] = useState(6);
  const [active, bank] = useState(true);
  const protect = streak >= 4,
    safe = cost <= 1;
  const defend = protect && safe;
  const leave = protect && active && room <= 5 && !safe;
  const plan = defend ? 'Spin double' : leave ? 'Release' : 'Single';
  return (
    <Lab
      title="How expensive is loyalty?"
      reset={() => {
        space(5);
        risk(2);
        make(6);
        bank(true);
      }}
      result={
        plan +
        '. ' +
        (defend
          ? 'The spin fits the one-hole allowance and keeps B2B alive.'
          : leave
            ? 'Both placements are costly. Releasing the bank opens space to plan again.'
            : !protect
              ? 'This coach saves chains of four or more. Master keeps the original move.'
              : 'The safer single breaks the chain. ' +
                (active ? 'There is still room above the stack.' : 'There is no bank to release.'))
      }
    >
      <div className="lab-pair">
        <div className="battle-queue">
          <Mascot face="master" size={80} mood={defend ? 'smug' : leave ? 'relief' : 'focus'} />
          <div className="ar-receipt">
            <span>Original</span>
            <b>Single</b>
          </div>
          <div className="ar-receipt">
            <span>Coach</span>
            <b>{plan}</b>
          </div>
          <div className="ar-receipt">
            <span>Next B2B</span>
            <b>{defend ? streak + 1 : leave ? streak : 0}</b>
          </div>
        </div>
        <div className="lab-options">
          <Range label="B2B" value={streak} max={10} onChange={make} />
          <Range label="Room" value={room} min={1} max={10} onChange={space} />
          <Range label="Extra holes" value={cost} max={4} onChange={risk} />
          <label>
            <input type="checkbox" checked={active} onChange={() => bank(!active)} /> Rows in the bank
          </label>
        </div>
      </div>
      <span className="lab-count">
        Two landings of equal height. Only the spin leaves extra holes. No active combo.
      </span>
    </Lab>
  );
}

export function Rhythm() {
  const [base, speed] = useState(2),
    [rival, choose] = useState(0),
    [long, mode] = useState(0);
  const [percent, scrub] = useState(60);
  const duration = 1000 / Math.min(5, base * [1, 1.18, 1.12][rival]);
  const moves: string[] = long
    ? ['Hold', 'Left', ...Array<string>(15).fill('Down'), 'Turn', 'Drop']
    : ['Left', 'Drop'];
  const weights = moves.map((s) => (s === 'Down' ? 1 : s === 'Drop' ? 4 : 3));
  const sum = weights.reduce<number>((a, b) => a + b, 0);
  let at = 0;
  const steps = moves.map((move, i) => {
    const start = 24 + (76 * at) / sum;
    at += weights[i];
    return { move, start, end: 24 + (76 * at) / sum };
  });
  const due = steps.filter((s) => s.end <= percent + 1e-8),
    next = steps[due.length];
  const row = Math.round((duration * percent) / 100);
  return (
    <Lab
      title="Place a deadline on every command"
      reset={() => {
        speed(2);
        choose(0);
        mode(0);
        scrub(60);
      }}
      result={
        due.length +
        ' of ' +
        moves.length +
        ' commands due. ' +
        (next
          ? 'Next up is ' +
            next.move.toLowerCase() +
            ' at ' +
            Math.round((next.end * duration) / 100) +
            ' ms.'
          : 'Landed. The last deadline is the same fraction of either route.')
      }
    >
      <Choices options={['Master', 'Speed Demon', '4-Wide']} current={rival} select={choose} />
      <div className="lab-pair">
        <div className="battle-queue">
          <Mascot
            face={rival === 0 ? 'master' : rival === 1 ? 'speed' : 'wide'}
            size={68}
            mood={next ? 'focus' : 'win'}
          />
          <b>{Math.round(duration)} ms per piece</b>
        </div>
        <div className="lab-options">
          <Range label="Base PPS" min={0.5} max={5} step={0.25} value={base} onChange={speed} />
          <Range label="Time" value={percent} max={100} onChange={scrub} readout={row + ' ms'} />
        </div>
      </div>
      <div
        className="route-time"
        role="img"
        aria-label={'Time spent on each input at ' + row + ' milliseconds'}
      >
        <span style={{ width: '24%' }}>Think</span>
        {steps.map(({ move, end, start }, i) => (
          <span
            key={i}
            data-action={move}
            className={i < due.length ? 'done' : ''}
            title={move + ' at ' + Math.round((end * duration) / 100) + ' ms'}
            style={{ width: end - start + '%' }}
          >
            {end - start >= 14 ? move : ''}
          </span>
        ))}
        <i style={{ left: percent + '%' }} />
      </div>
      <Choices options={['Slide', 'Long route']} current={long} select={mode} />
      <span className="lab-count">
        {long ? 'Hold, slide, 15 quick steps down, turn, drop.' : 'A slide costs 3 units and a drop costs 4.'}{' '}
        Roll fixed at 0.5.
      </span>
    </Lab>
  );
}

export function Handoff() {
  const [ms, tick] = useState(100),
    [take, drive] = useState(false),
    [forget, wipe] = useState(true);
  const [move, steer] = useState(0);
  // A timeline of poses. A stale driver can still move the current piece.
  const stale = take && !forget,
    running = !take || stale;
  const dropped = running && ms >= 300;
  const x = 3 + move - Number(running && ms >= 200);
  const start = dropped ? 5 : 1;
  const rows = Array.from({ length: 7 }, (_, y) => {
    if (y === start) return '.'.repeat(x + 1) + 'T' + '.'.repeat(8 - x);
    if (y === start + 1) return '.'.repeat(x) + 'TTT' + '.'.repeat(7 - x);
    return '..........';
  });
  const reset = () => {
    tick(100);
    drive(false);
    steer(0);
  };
  return (
    <Lab
      title="Who pressed drop?"
      reset={() => {
        reset();
        wipe(true);
      }}
      result={
        dropped
          ? take
            ? 'A stale drop landed your piece. Replay with the old program cleared.'
            : 'The CPU completed its three commands.'
          : ms === 300
            ? 'The original deadline passed. You still have the piece.'
            : take
              ? forget
                ? 'Version 1. The old cursor cannot advance.'
                : 'Version 0. Your input and the old commands can interleave.'
              : 'The bot slid left at 100 ms. Its second slide is due at 200 and its drop at 300.'
      }
    >
      <div className="lab-pair">
        <Matrix rows={rows} size={19} name={'T at column ' + x + ' and row ' + start} />
        <div className="lab-options">
          <div className="ar-receipt">
            <span>{take ? 'You' : 'CPU'}</span>
            <b>{ms} ms</b>
          </div>
          <label>
            <input
              type="checkbox"
              checked={forget}
              onChange={() => {
                wipe(!forget);
                reset();
              }}
            />{' '}
            Clear old program
          </label>
          <button className="btn small" disabled={take || ms !== 100} onClick={() => drive(true)}>
            Take over
          </button>
          <button
            className="btn small"
            disabled={!take || dropped || move === 2}
            onClick={() => steer(move + 1)}
          >
            Move right
          </button>
          <button className="btn primary small" onClick={() => (ms === 300 ? reset() : tick(ms + 100))}>
            {ms === 300 ? 'Replay' : '+100 ms'}
          </button>
        </div>
      </div>
    </Lab>
  );
}

export function DuelClock() {
  const [ms, move] = useState(5000),
    [side, drop] = useState(1);
  const early = ms < 5000;
  const before = early && side === 0;
  const bank = before ? 8 : 4,
    released = bank + Math.floor(bank * 0.75);
  const cancelled = side ? 4 : 0;
  const first = early ? 'Drop' : 'Release',
    second = early ? 'Release' : 'Drop';
  return (
    <Lab
      title="One millisecond at the boundary"
      reset={() => {
        move(5000);
        drop(1);
      }}
      result={
        !side
          ? early
            ? 'The extra four are in. Four more base rows also add three to the bank bonus.'
            : 'The Zone closes first. Four rows leave as a separate attack.'
          : early
            ? 'Master sends 4 first. Perfect cancels them on release and sends the remaining 3.'
            : 'Perfect sends 7 first. Master cancels 4 with the landing. The 3 remaining rows still have to land.'
      }
    >
      <Choices options={['Perfect drops', 'Master drops']} current={side} select={drop} />
      <div className="row-lab">
        <div>
          <Mascot face="perfect" size={60} mood={before ? 'bliss' : 'focus'} />
          <b>Perfect</b>
          <span>
            {bank} frozen · {released} power
          </span>
        </div>
        <div>
          <Mascot face="master" size={60} mood={side ? 'smug' : 'idle'} facing={-1} />
          <b>Master</b>
          <span>{released - cancelled + Number(!side && !before) * 4} pending</span>
        </div>
      </div>
      <Range label="Four-line drop" min={4999} max={5001} value={ms} onChange={move} unit=" ms" />
      <div className="split-strip">
        <div className="passed">
          <span>{Math.min(ms, 5000)} ms</span>
          <b>1 · {first}</b>
        </div>
        <div>
          <span>{Math.max(ms, 5000)} ms</span>
          <b>2 · {second}</b>
        </div>
      </div>
      <span className="lab-count">
        Perfect starts with 4 frozen, power 4 and one quarter. Time runs out at 5000 ms. Clear base 4, no
        streak bonuses.
      </span>
    </Lab>
  );
}
