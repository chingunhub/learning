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
  if (!packet || typeof packet !== 'object' || Array.isArray(packet)) return null;
  if (packet.type === 'text') {
    const text = tidy(packet.text);
    return text ? { type: 'text', text } : null;
  }
  if (packet.type === 'sticker' && cast.some((entry) => entry.id === packet.id)) {
    return { type: 'sticker', id: packet.id };
  }
  return null;
}

export function suggestion(result) {
  if (result.perfect) return 'empty';
  if (result.spin && result.spin !== 'none') return 'nice';
  if (result.combo >= 4) return 'chain';
  if (result.pps >= 3) return 'fast';
  return result.winner ? 'gg' : 'close';
}
