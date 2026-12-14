export type Voice = { at: number; hz: number; ms: number; peak: number; type: OscillatorType };
export const attacks = ['Combo', 'Spin', 'Break', 'Quad', 'Perfect'];
export function phrase(cue: number, chain: number, spacing: number): Voice[] {
  const steps = [[[0, 2, 4, 7, 9][(chain - 1) % 5]], [4, 7, 12], [4, 0, -5], [0, 7, 12], [0, 4, 7, 12, 16]][
    cue
  ];
  const power = chain / (chain + 8);
  return [
    { at: 0, hz: 110, ms: 70, peak: 0.06, type: 'triangle' },
    ...steps.map((x, i) => ({
      at: 24 + i * spacing,
      hz: 330 * 2 ** (x / 12),
      ms: 180 + 80 * power,
      peak: 0.045 + 0.025 * power,
      type: 'sine' as const,
    })),
  ];
}
export function level({ at, ms, peak }: Voice, now: number, attack = 6, linear = false) {
  const age = now - at;
  if (age <= 0 || age >= ms + 8) return 0;
  if (age < attack) return (peak * age) / attack;
  if (age >= ms) return 0.0001 * (1 - (age - ms) / 8);
  const progress = (age - attack) / (ms - attack);
  return linear ? peak + (0.0001 - peak) * progress : peak * (0.0001 / peak) ** progress;
}

// The speakers and the silent sample inspection use the very same nodes
// and ramps. The offline context needs no extra lead time.
export function schedule(ctx: BaseAudioContext, now: number, score: Voice[], attack = 6, linear = false) {
  let longest = 0;
  for (const n of score) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = n.type;
    osc.frequency.value = n.hz;
    osc.connect(gain).connect(ctx.destination);
    const t = now + n.at / 1000,
      end = t + n.ms / 1000;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(n.peak, t + attack / 1000);
    if (linear) gain.gain.linearRampToValueAtTime(0.0001, end);
    else gain.gain.exponentialRampToValueAtTime(0.0001, end);
    gain.gain.linearRampToValueAtTime(0, end + 0.008);
    osc.start(t);
    osc.stop(end + 0.008);
    longest = Math.max(longest, n.at + n.ms + 8);
  }
  return longest;
}

export function sampleCode(score: Voice[], probe: number) {
  const rows = score.map(
    (n) =>
      '  { at: ' + n.at + ', ms: ' + Number(n.ms.toFixed(4)) + ', hz: ' + Number(n.hz.toFixed(2)) + ' },',
  );
  return [
    '// A snapshot of your bars. Only timing and pitch matter here.',
    'const notes = [',
    ...rows,
    '];',
    'const now = ' + probe + ';',
    'const sounding = [];',
    'for (const note of notes) {',
    '  // Each oscillator runs for eight extra milliseconds.',
    '  const end = note.at + note.ms + 8;',
    '  if (now >= note.at && now < end) {',
    '    sounding.push(note.hz);',
    '  }',
    '}',
    "console.log(sounding.length, 'running');",
  ].join('\n');
}

export const sampleRate = 48000;
export interface Signal {
  samples: Float32Array;
  calculated: boolean;
}
export function synthesize(score: Voice[], attack: number, straight: boolean): Signal {
  const samples = new Float32Array(sampleCount(score));
  const k = sampleRate / 1000;
  for (const note of score) {
    const stop = (note.at + note.ms + 8) * k;
    for (let i = Math.ceil(note.at * k); i < stop; i++) {
      const phase = ((i / k - note.at) / 1000) * note.hz * 2 * Math.PI;
      const sine = Math.sin(phase);
      const value = note.type === 'triangle' ? (2 / Math.PI) * Math.asin(sine) : sine;
      samples[i] += value * level(note, i / k, attack, straight);
    }
  }
  return { samples, calculated: true };
}
function sampleCount(score: Voice[]) {
  // Include the first sample at silence, so the probe can reach the stop time.
  return Math.ceil((Math.max(0, ...score.map((n) => n.at + n.ms + 8)) * sampleRate) / 1000) + 1;
}
export async function renderSignal(score: Voice[], attack: number, straight: boolean): Promise<Signal> {
  try {
    const ctx = new OfflineAudioContext(1, sampleCount(score), sampleRate);
    schedule(ctx, 0, score, attack, straight);
    const buffer = await ctx.startRendering();
    return { samples: buffer.getChannelData(0), calculated: false };
  } catch {
    // Some readers have no audio backend at all. This fallback is an
    // analytical signal. A browser may band-limit its triangle differently.
    return synthesize(score, attack, straight);
  }
}

/** Export the short, locally generated mono example as signed 16-bit PCM. */
export function waveFile(samples: Float32Array) {
  const bytes = samples.length * 2;
  const data = new DataView(new ArrayBuffer(44 + bytes));
  function tag(offset: number, name: string) {
    for (let j = 0; j < name.length; j++) data.setUint8(offset + j, name.charCodeAt(j));
  }
  tag(0, 'RIFF');
  data.setUint32(4, bytes + 36, true);
  tag(8, 'WAVEfmt ');
  data.setUint32(16, 16, true);
  data.setUint16(20, 1, true);
  data.setUint16(22, 1, true);
  data.setUint32(24, sampleRate, true);
  data.setUint32(28, sampleRate * 2, true);
  data.setUint16(32, 2, true);
  data.setUint16(34, 16, true);
  tag(36, 'data');
  data.setUint32(40, bytes, true);
  samples.forEach((value, i) => {
    const amplitude = Math.min(1, Math.max(-1, value));
    data.setInt16(44 + i * 2, Math.round(amplitude * 32767), true);
  });
  return data.buffer;
}
