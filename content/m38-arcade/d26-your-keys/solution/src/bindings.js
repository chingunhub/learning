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
  if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', ' '].includes(key)) return true;
  return typeof key === 'string' && /^[a-z]$/.test(key) && key !== 'p' && key !== 'r';
}

export function assign(layout, action, key) {
  if (!Object.hasOwn(defaults, action) || !available(key) || layout[action] === key) return layout;
  const next = { ...layout };
  const other = Object.keys(layout).find((name) => layout[name] === key);
  if (other) next[other] = layout[action];
  next[action] = key;
  return next;
}

export function translate(layout, key) {
  const action = Object.keys(layout).find((name) => layout[name] === key);
  if (action) return defaults[action];
  return key === 'x' || key === 'Shift' ? key : null;
}
