import { tidy } from './text.js';

export const cast = [
  { id: 'nice', face: 'master', mood: 'win', label: 'Nice spin!' },
  { id: 'empty', face: 'perfect', mood: 'bliss', label: 'Spotless!' },
  { id: 'fast', face: 'speed', mood: 'smug', label: 'Too fast' },
  { id: 'close', face: 'counter', mood: 'stun', label: 'So close' },
  { id: 'chain', face: 'wide', mood: 'win', label: 'Keep going!' },
  { id: 'again', face: 'adaptive', mood: 'focus', label: 'Again?' },
  { id: 'gg', face: 'stacker', mood: 'bliss', label: 'Good game' },
];

export function body(packet) {
  // TODO: Accept one of two variants and return only its trusted fields.
  return null;
}

export function suggestion(result) {
  // TODO: Recommend one face. Never send anything from here.
}
