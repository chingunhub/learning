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
  const result = fresh(reduced);
  const saved = data?.settings;
  if (data?.version !== 1 || !saved || typeof saved !== 'object' || Array.isArray(saved))
    return result;
  for (const [key, values] of Object.entries(options)) {
    if (values.includes(saved[key])) result[key] = saved[key];
  }
  for (const key of ['sound', 'still']) {
    if (typeof saved[key] === 'boolean') result[key] = saved[key];
  }
  const actions = Object.keys(defaults);
  const keys = actions.map((action) => saved.layout?.[action]);
  if (keys.every(available) && new Set(keys).size === actions.length) {
    for (const action of actions) result.layout[action] = saved.layout[action];
  }
  return result;
}

export function read(storage, key, reduced) {
  try {
    const text = storage().getItem(key);
    return recover(JSON.parse(text), reduced);
  } catch {
    return fresh(reduced);
  }
}

export function write(storage, key, settings) {
  try {
    storage().setItem(key, JSON.stringify({ version: 1, settings }));
    return true;
  } catch {
    return false;
  }
}
