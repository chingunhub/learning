import { useState } from 'react';
import { cast, faces, Mascot } from '../components/Mascot';
import type { Mood, Face } from '../art/avatars';
import { Lab } from './Lab';
import { Choices, Range } from './LabWidgets';
import { Timeline } from './MotionLabs';

const events = ['Spin', 'Perfect + clutch', 'Break', 'Chain of 8', 'Combo of 5', 'Quad', 'Quiet lock'];
function emotion(mode: number, face: Face, clutchFirst: boolean): [Mood, number] {
  if (mode === 1)
    return clutchFirst
      ? [face === 'counter' ? 'smug' : 'relief', 1300]
      : [face === 'perfect' ? 'bliss' : 'win', 1600];
  if (mode === 2) return [face === 'speed' ? 'rage' : 'stun', 1100];
  if (mode === 0 && face === 'master') return ['laugh', 1000];
  if (mode === 3 && face === 'speed') return ['smug', 900];
  if (mode === 4 && face === 'wide') return ['hype', 900];
  if (mode === 5 && face === 'stacker') return ['bliss', 900];
  return mode === 6 ? ['focus', 240] : ['hype', 600];
}

export function Act() {
  const [mode, pick] = useState(1),
    [age, seek] = useState(0),
    [first, swap] = useState(false);
  const onStage = faces.map((f) => {
    const [m, d] = emotion(mode, f, first);
    return { face: f, mood: age < d ? m : ('idle' as Mood), duration: d };
  });
  return (
    <Lab
      title="Seven readings of the same event"
      reset={() => {
        pick(1);
        seek(0);
        swap(false);
      }}
      result={
        mode === 1
          ? first
            ? 'Counter takes the spotlight. Everyone misses the empty well.'
            : 'Perfect gets the longest celebration. The clutch rule never runs.'
          : onStage.filter((f) => f.mood !== 'idle').length +
            ' still reacting. The last face returns to idle at ' +
            Math.max(...onStage.map((f) => f.duration)) +
            ' ms.'
      }
    >
      <Choices
        options={events}
        current={mode}
        select={(i) => {
          pick(i);
          seek(0);
        }}
      />
      <div className="face-lab">
        {onStage.map(({ face, mood }) => (
          <div key={face}>
            <Mascot face={face} mood={mood} size={72} />
            <strong>{cast[face].name}</strong>
            <span>{mood}</span>
          </div>
        ))}
      </div>
      {mode === 1 && (
        <label className="lab-check">
          <input type="checkbox" checked={first} onChange={(e) => swap(e.target.checked)} /> Check clutch
          first
        </label>
      )}
      <Timeline length={1700} now={age} at={seek} step={10} label="Age" />
    </Lab>
  );
}

const marks = [
  { name: 'Perfect clear', priority: 6 },
  { name: 'Quiet lock', priority: 0 },
  { name: 'T spin', priority: 4 },
  { name: 'L spin', priority: 4 },
  { name: 'Four lines', priority: 3 },
  { name: 'Quiet lock', priority: 0 },
];
export function Mix() {
  const [time, seek] = useState(780),
    [gap, set] = useState(240);
  const all = marks.map((m, i) => ({ ...m, age: time - gap * i, index: i }));
  const seen = all.filter((m) => m.age >= 0);
  const alive = seen.filter((m) => m.age < 1600);
  const keep = alive.slice(-4);
  const caption = keep
    .filter((m) => m.age < 950 && m.priority > 0)
    .reduce<(typeof all)[number] | null>(
      (best, m) => (!best || m.priority >= best.priority ? m : best),
      null,
    );
  return (
    <Lab
      title="Which landing owns the title?"
      reset={() => {
        seek(780);
        set(240);
      }}
      result={`${seen.length} landings · ${keep.length} pictures · ${alive.length - keep.length} removed early. ${caption ? caption.name + ' wins with priority ' + caption.priority + '.' : 'The caption strip is empty.'}`}
    >
      <div className="title-lab">
        <strong>{caption?.name || '—'}</strong>
        {all.map((m) => {
          const current = keep.includes(m);
          const state = m.age < 0 ? 'Later' : m.age >= 1600 ? 'Done' : current ? m.age + ' ms' : 'Evicted';
          return (
            <div key={m.index} data-won={m === caption}>
              <span>{m.name}</span>
              <div>
                <span style={{ width: (current ? (100 * (1600 - m.age)) / 1600 : 0) + '%' }} />
              </div>
              <span>{state}</span>
            </div>
          );
        })}
      </div>
      <Range label="Gap" value={gap} onChange={set} min={120} max={450} step={10} unit=" ms" />
      <Timeline length={3900} now={time} at={seek} step={10} />
    </Lab>
  );
}
