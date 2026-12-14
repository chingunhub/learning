import { expect } from 'expect';
import * as subject from '../src/synth.js';
const notes = [
  { at: 0, hz: 110, ms: 70, peak: 0.06, type: 'triangle' },
  { at: 125, hz: 660, ms: 210, peak: 0.045, type: 'sine' },
];
function rig() {
  const oscillators = [];
  const gains = [];
  const audio = {
    destination: {},
    reads: 0,
    oscillators,
    gains,
    get currentTime() {
      return 5 + this.reads++;
    },
    createOscillator() {
      const osc = {
        frequency: {},
        connect(node) {
          this.to = node;
          return node;
        },
        start(t) {
          this.begin = t;
        },
        stop(t) {
          this.end = t;
        },
      };
      oscillators.push(osc);
      return osc;
    },
    createGain() {
      const curve = [];
      const gain = {
        connect(node) {
          this.to = node;
          return node;
        },
        curve,
        gain: {
          setValueAtTime(v, t) {
            curve.push(['set', v, t]);
            return this;
          },
          linearRampToValueAtTime(v, t) {
            curve.push(['linear', v, t]);
            return this;
          },
          exponentialRampToValueAtTime(v, t) {
            curve.push(['exp', v, t]);
            return this;
          },
        },
      };
      gains.push(gain);
      return gain;
    },
  };
  return audio;
}

test(
  'Mute and silence create no nodes and never read the clock',
  () => {
    const a = rig();
    expect(subject.play(null, notes)).toBe(0);
    expect(subject.play(a, notes, true)).toBe(0);
    expect(subject.play(a, [])).toBe(0);
    expect(a.reads).toBe(0);
    expect(a.oscillators).toHaveLength(0);
  },
  { hint: 'Guard each quiet case before reading audio.currentTime.' },
);

test(
  'A fresh voice and an independent envelope for each pitch',
  () => {
    const a = rig();
    expect(subject.play(a, notes, false)).toBe(2);
    expect(a.oscillators).toHaveLength(2);
    expect(a.gains).toHaveLength(2);
    a.oscillators.forEach((osc, i) => {
      expect(osc.type).toBe(notes[i].type);
      expect(osc.frequency.value).toBe(notes[i].hz);
      expect(osc.to).toBe(a.gains[i]);
      expect(osc.to.to).toBe(a.destination);
    });
  },
  { hint: 'Each oscillator feeds its own gain, which feeds the destination.' },
);

test(
  'Notes share one time base and use seconds',
  () => {
    const a = rig();
    subject.play(a, notes);
    expect(a.reads).toBe(1);
    expect(a.oscillators[0].begin).toBeCloseTo(5);
    expect(a.oscillators[1].begin).toBeCloseTo(5.125);
    expect(a.oscillators[1].end).toBeCloseTo(5.343, 6);
  },
  {
    hint: 'Read the origin outside the loop. Add delay, duration and the last eight milliseconds.',
  },
);

test(
  'The gain rises, rings down and reaches zero before stopping',
  () => {
    const a = rig();
    subject.play(a, notes);
    const curve = a.gains[1].curve;
    expect(curve.map(([type]) => type)).toEqual(['set', 'linear', 'exp', 'linear']);
    const expected = [
      [0, 5.125],
      [0.045, 5.131],
      [0.0001, 5.335],
      [0, 5.343],
    ];
    curve.forEach(([, v, t], i) => {
      expect(v).toBeCloseTo(expected[i][0], 7);
      expect(t).toBeCloseTo(expected[i][1], 7);
    });
  },
  { hint: 'A positive target for the exponential tail. A final straight line to zero.' },
);
