import { bestOf, masterValue, stackValue } from './master.js';
import { setUp } from './setups.js';
import { blueprint } from './blueprint.js';
import { adapt } from './adaptive.js';
import { perfect } from './perfect.js';
import { wide } from './wide.js';
import { speed } from './speed.js';
import { counter } from './counter.js';
import { offers } from './offers.js';
import { makeBudget } from './budget.js';

export const cast = ['master', 'perfect', 'wide', 'speed', 'counter', 'stacker', 'adaptive'];

export function stacker(roots) {
  // TODO: keep the right edge open, unless it's time to escape.
  return null;
}

export function choose(view, face, settings = {}) {
  // TODO: share a question and a return shape, never last turn's budget.
  return null;
}
