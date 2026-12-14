export const defaults = Object.freeze({
  left: 'ArrowLeft',
  right: 'ArrowRight',
  soft: 'ArrowDown',
  drop: ' ',
  clockwise: 'ArrowUp',
  counter: 'z',
  flip: 'a',
  hold: 'c',
  zone: 'v',
});

export function available(key) {
  // TODO accept the playable keys. Keep P and R reserved.
  return false;
}

export function assign(layout, action, key) {
  // TODO swap an existing owner onto the old key.
  return layout;
}

export function translate(layout, key) {
  // TODO map physical key to action to default signal.
  return null;
}
