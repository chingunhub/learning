import { defaults, available } from './bindings.js';

export const options = {
  scene: ['valley', 'auto', 'canvas'],
  skin: ['tiles', 'film'],
  board: ['night', 'violet', 'ink'],
  guide: ['outline', 'cells', 'off'],
  garbage: ['stripes', 'bolts', 'plain'],
  last: ['sprint', 'blitz', 'dig', 'survival', 'marathon', 'free', 'zone', 'duel', 'royale'],
};

export function fresh(reduced) {
  return {
    scene: 'valley',
    skin: 'tiles',
    board: 'night',
    guide: 'outline',
    garbage: 'stripes',
    last: 'sprint',
    sound: true,
    still: reduced,
    layout: { ...defaults },
  };
}

export function recover(data, reduced) {
  // TODO rebuild a safe profile. Check the layout as a whole.
  return fresh(reduced);
}

export function read(storage, key, reduced) {
  // TODO recover from missing, blocked or damaged saves.
  return fresh(reduced);
}

export function write(storage, key, settings) {
  // TODO write a versioned envelope. Report success.
  return false;
}
