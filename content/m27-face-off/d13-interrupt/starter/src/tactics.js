import { expert as choose } from '../rivals/expert.js';
import { bestOf, masterValue } from '../rivals/master.js';

export function consider(view, style, roots, pick) {
  // TODO: when is interrupting worth more than staying on plan?
  return pick;
}

export function coach(view, face, settings = {}) {
  // TODO: use the hook, then decide whether to activate first.
  return choose(view, face, settings);
}
