import { play } from './src/synth.js';

// Log the audio clock without playing a sound.
const osc = {
  frequency: {}, connect() {}, start: console.log, stop: console.log,
};
const gain = {
  setValueAtTime: console.log,
  linearRampToValueAtTime: console.log,
  exponentialRampToValueAtTime: console.log,
};
const audio = {
  currentTime: 3,
  createOscillator: () => osc,
  createGain: () => ({ gain, connect() {} }),
};
const tone = { type: 'sine', at: 40, hz: 440, ms: 100, peak: 0.08 };
play(audio, [tone]);
