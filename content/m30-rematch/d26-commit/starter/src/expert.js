import { choose } from './choose.js';
import { box } from './box.js';
import { chase } from './chase.js';
import { pack } from './patterns.js';

export function refine(view, style, roots, pick) {
  // TODO: Test the good-move and danger rules before starting another search.
  // TODO: Revise only the specialist styles that benefit.
  return pick;
}

export function expert(view, face, settings = {}) {
  // TODO: Adjust patience without mutating view. Wrap the caller's consider hook.
  // TODO: Save whether the final decision gives Adaptive a reason to persist.
  return choose(view, face, settings);
}
