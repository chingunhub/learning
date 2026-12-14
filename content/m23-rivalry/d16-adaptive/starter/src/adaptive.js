import { measure } from '../cpu/features.js';
import { inspect } from './counter.js';
import { lanes } from './lanes.js';
import { shortFinish } from './memo.js';

export function adapt(view, roots, previous = null, budget = 12) {
  // TODO: choose one style from the board, urgent opportunities and the last commitment.
  return { style: 'master', why: 'open', age: 1 };
}
