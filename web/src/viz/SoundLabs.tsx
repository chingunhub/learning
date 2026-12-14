import { useEffect, useMemo, useState } from 'react';
import { Lab } from './Lab';
import { Choices, Range } from './LabWidgets';
import { Listen } from './Listen';
import { Trace } from '../trace/Trace';
import {
  attacks,
  level,
  phrase,
  sampleCode,
  renderSignal,
  sampleRate,
  waveFile,
  type Voice,
  type Signal,
} from './soundModel';

function semitones(hz: number) {
  return Math.round(12 * Math.log2(hz / 330));
}
const timeAt = (n: number) => (100 * n) / 800 + '%';

function SaveSound({
  score,
  attack = 6,
  linear = false,
  name,
}: {
  score: Voice[];
  attack?: number;
  linear?: boolean;
  name: string;
}) {
  const [working, busy] = useState(false);
  const [problem, report] = useState(false);
  async function save(doc: Document) {
    busy(true);
    report(false);
    try {
      const signal = await renderSignal(score, attack, linear);
      const url = URL.createObjectURL(new Blob([waveFile(signal.samples)], { type: 'audio/wav' }));
      try {
        const link = doc.createElement('a');
        link.href = url;
        link.download = 'Blockfall-' + name + '.wav';
        link.click();
      } finally {
        setTimeout(() => URL.revokeObjectURL(url), 10000);
      }
    } catch {
      report(true);
    } finally {
      busy(false);
    }
  }
  return (
    <button
      type="button"
      className="btn small"
      disabled={working}
      title="Download this sound as a WAV file"
      onClick={(e) => void save(e.currentTarget.ownerDocument)}
    >
      {working ? 'Rendering…' : problem ? 'Retry WAV' : 'Save WAV'}
    </button>
  );
}
export function Motif() {
  const [cue, pick] = useState(4),
    [chain, set] = useState(4),
    [spacing, space] = useState(64);
  const [probe, seek] = useState(100),
    [selection, select] = useState(1);
  const [solo, isolate] = useState(false);
  const [clock, show] = useState<number>();
  const score = phrase(cue, chain, spacing);
  const chosen = score[selection];
  const end = chosen.at + chosen.ms + 8;
  const time = clock ?? probe;
  const voices = solo ? [chosen] : score;
  const alive = (n: Voice, t: number) => t >= n.at && t < n.at + n.ms + 8;
  const count = voices.filter((n) => alive(n, probe)).length;
  const highest = Math.max(...voices.map((n) => voices.filter((other) => alive(other, n.at)).length));
  const result =
    attacks[cue] +
    ' · ' +
    count +
    ' running at ' +
    probe +
    ' ms. At most ' +
    highest +
    ' at once. ' +
    (alive(chosen, probe)
      ? 'Note ' + selection + ' has gain ' + level(chosen, probe).toFixed(4) + '.'
      : probe < chosen.at
        ? 'The selected note has yet to start.'
        : 'The selected oscillator has stopped.');
  return (
    <Lab
      title="Hear the shape of a clear"
      reset={() => {
        pick(4);
        set(4);
        space(64);
        select(1);
        seek(100);
        isolate(false);
        show(undefined);
      }}
      result={result}
    >
      <Choices
        options={attacks}
        current={cue}
        select={(v) => {
          pick(v);
          select(1);
          isolate(false);
        }}
      />
      <div className="audio-strip">
        <div className="audio-roll" role="group" aria-label="Notes by pitch and start time">
          {[0, 200, 400, 600, 800].map((t) => (
            <div key={t} style={{ left: timeAt(t) }}>
              <span>
                {t}
                {!t ? ' ms' : ''}
              </span>
            </div>
          ))}
          {score.map((n, i) => {
            const d = semitones(n.hz);
            const label = i === 0 ? 'Hit' : (d >= 0 ? '+' : '') + d;
            const lit = alive(n, time) && (!solo || selection === i);
            return (
              <button
                type="button"
                key={i}
                className="audio-note"
                data-playing={lit}
                data-hit={!i}
                style={{
                  top: !i ? '89%' : 8 + (16 - d) * 3.32 + '%',
                  left: timeAt(n.at),
                  width: timeAt(n.ms + 8),
                  opacity: solo && selection !== i ? 0.46 : 1,
                }}
                onClick={() => {
                  select(i);
                  seek(n.at + 6);
                }}
                aria-pressed={selection === i}
                aria-label={'Note ' + i + ' · ' + Math.round(n.hz) + ' Hz at ' + n.at + ' ms'}
              >
                <span>{label}</span>
                <i style={{ width: (100 * level(n, time)) / n.peak + '%' }} />
              </button>
            );
          })}
          <i className="sound-needle" style={{ left: timeAt(time) }} />
        </div>
      </div>
      <div className="sound-choice">
        <span>
          <b>notes[{selection}]</b> {Math.round(chosen.hz)} Hz · {chosen.type} · {chosen.at}–
          {Number(end.toFixed(1))} ms
        </span>
        <label>
          <input type="checkbox" checked={solo} onChange={(e) => isolate(e.target.checked)} /> Solo
        </label>
      </div>
      <div className="sound-faders">
        <Range
          label={['Combo', 'Chain', 'Lost', 'Chain', 'Chain'][cue]}
          min={1}
          max={32}
          value={chain}
          onChange={set}
        />
        {score.length > 2 && (
          <Range label="Spacing" max={125} min={0} value={spacing} onChange={space} unit=" ms" />
        )}
        <Range label="Probe" min={0} max={800} value={probe} onChange={seek} unit=" ms" />
      </div>
      <div className="sound-buttons">
        <Listen
          score={voices}
          clock={show}
          caption={solo ? 'Just note ' + selection : voices.length + ' notes'}
        />
        <SaveSound score={voices} name={attacks[cue] + (solo ? '-note-' + selection : '')} />
        <Trace source={sampleCode(voices, probe)} />
      </div>
    </Lab>
  );
}

// A few hundred dots are enough for the overview. Zoom all the way to
// individual samples with a short window around the probe.
type Wave = Signal & { id: string };
function Waveform({
  note,
  attack,
  linear,
  probe,
}: {
  note: Voice;
  attack: number;
  linear: boolean;
  probe: number;
}) {
  const [wave, render] = useState<Wave>();
  const id = [attack, linear, note.hz].join('/');
  useEffect(() => {
    let left = false;
    const timer = setTimeout(async () => {
      const signal = await renderSignal([note], attack, linear);
      if (!left) render({ id, ...signal });
    }, 75);
    return () => {
      left = true;
      clearTimeout(timer);
    };
  }, [id]);
  const samples = wave?.id === id ? wave.samples : undefined;
  const start = Math.max(0, Math.min(196, probe - 6));
  const k = sampleRate / 1000;
  const index = probe * k;
  const sample = samples?.[index] ?? 0;
  const points = useMemo(() => {
    if (!samples) return '';
    return Array.from(
      { length: 12 * k + 1 },
      (_, i) => (20 + (i / (12 * k)) * 480).toFixed(2) + ',' + (70 - samples[start * k + i] * 970).toFixed(2),
    ).join(' ');
  }, [start, samples]);
  const text = !samples
    ? 'Rendering the signal locally…'
    : 'Sample ' + index + ' · ' + Number(sample.toFixed(5)).toFixed(5);
  return (
    <div className="sample-panel">
      <div>
        <b>{wave?.calculated ? 'Calculated sine' : 'Browser audio'} · 12 ms</b>
        <span
          className="sample-reading"
          data-mode={wave?.calculated ? 'calculated' : 'audio'}
          data-index={index}
          data-value={samples ? sample : undefined}
        >
          {text}
        </span>
      </div>
      {samples && (
        <svg viewBox="0 0 520 169" className="motion-panel" role="img" aria-label={text}>
          <rect width="520" height="169" fill="#121b32" rx="10" />
          <path d="M20 70H500" stroke="#576283" />
          {Array.from({ length: 13 }, (_, j) => (
            <path key={j} d={'M' + (20 + 40 * j) + ' 13V126'} stroke="#354364" />
          ))}
          <polyline points={points} stroke="#76e7d9" strokeWidth="2" fill="none" />
          <line
            x1={20 + (probe - start) * 40}
            x2={20 + (probe - start) * 40}
            y1="10"
            y2="130"
            stroke="#ffce77"
          />
          <circle cx={20 + (probe - start) * 40} cy={70 - sample * 970} fill="#ffce77" r="5" />
          <text x="20" y="152" fill="#dce3fc" fontSize="14">
            {start} ms
          </text>
          <text x="500" y="152" fill="#dce3fc" textAnchor="end" fontSize="14">
            {start + 12} ms
          </text>
        </svg>
      )}
    </div>
  );
}
export function Envelope() {
  const [attack, ramp] = useState(6),
    [linear, set] = useState(0),
    [probe, seek] = useState(50);
  const [hz, tune] = useState(440);
  const [clock, show] = useState<number>();
  const [open, reveal] = useState(false);
  const peak = 0.055,
    end = 200,
    tail = 8;
  const note: Voice = { at: 0, hz, ms: end, peak, type: 'sine' };
  const gain = (t: number) => level(note, t, attack, !!linear);
  const x = (t: number) => 26 + t * 2.25,
    y = (t: number) => 157 - gain(t) * 2300;
  const pts = Array.from({ length: end + tail + 1 }, (_, i) => [x(i), y(i)].join(',')).join(' ');
  const t = clock ?? probe;
  return (
    <Lab
      title="A bell or a horn?"
      reset={() => {
        ramp(6);
        set(0);
        seek(50);
        tune(440);
        reveal(false);
        show(undefined);
      }}
      result={
        hz +
        ' Hz · Gain ' +
        gain(probe).toFixed(5) +
        ' at ' +
        probe +
        ' ms. ' +
        (probe < attack
          ? 'Climbing to the peak.'
          : probe < end
            ? 'The tone has ' + Math.round((gain(probe) / peak) * 100) + '% of the peak gain.'
            : probe < end + tail
              ? 'The last few samples fade to silence.'
              : 'The oscillator can stop.')
      }
    >
      <Choices options={['Exponential fall', 'Straight fall']} select={set} current={linear} />
      <svg
        viewBox="0 0 520 200"
        role="img"
        className="motion-panel"
        aria-label="Gain over 208 milliseconds, including a short attack and tail"
      >
        <rect width={520} height={200} rx="10" fill="#111932" />
        <path d="M26 30V157H494 M26 30H494" stroke="#495679" strokeDasharray="4 4" fill="none" />
        <polygon points={'26,157 ' + pts + ' 494,157'} fill="#78ffed" opacity=".17" />
        <polyline points={pts} fill="none" stroke="#83e4db" strokeWidth={2.4} />
        <path d={'M' + x(t) + ' 12V157'} stroke="#f7d284" />
        <circle cx={x(t)} cy={y(t)} r="5" fill="#fcd089" />
        <text x="26" y="181" fill="#c7d7f1" fontSize={14}>
          0 ms
        </text>
        <text x="490" y="181" fill="#c7d7f1" fontSize={14} textAnchor="end">
          208 ms
        </text>
        <text x="490" y="22" fill="#c7d7f1" fontSize={14} textAnchor="end">
          Peak 0.055
        </text>
      </svg>
      <div className="sound-faders">
        <Range label="Attack" min={1} max={110} value={attack} onChange={ramp} unit=" ms" />
        <Range label="Probe" min={0} max={end + tail} value={probe} onChange={seek} unit=" ms" />
        {open && <Range label="Pitch" min={110} max={880} value={hz} step={110} onChange={tune} unit=" Hz" />}
      </div>
      {open && <Waveform note={note} linear={!!linear} attack={attack} probe={probe} />}
      <div className="sound-buttons">
        <Listen score={[note]} attack={attack} linear={!!linear} clock={show} caption={hz + ' Hz'} />
        <SaveSound
          score={[note]}
          attack={attack}
          linear={!!linear}
          name={hz + 'Hz-' + (linear ? 'linear' : 'bell')}
        />
        <button className="btn small" aria-expanded={open} type="button" onClick={() => reveal(!open)}>
          {open ? 'Hide waveform' : 'Inspect waveform'}
        </button>
      </div>
    </Lab>
  );
}
