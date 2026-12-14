import { bestOf, stackValue, masterValue } from './master.js';
import { fromBook } from './book.js';
import { shortFinish } from './memo.js';

export function perfect(view, roots, budget = 48) {
  // TODO: check for a win, proof, or opener before taking the fallback.
  if (!roots.length) return null;
  return { ...bestOf(roots, stackValue), reason: 'stack', plan: [] };
}
