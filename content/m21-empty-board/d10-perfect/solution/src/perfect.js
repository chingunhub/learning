import { bestOf, stackValue, masterValue } from './master.js';
import { fromBook } from './book.js';
import { shortFinish } from './memo.js';

export function perfect(view, roots, budget = 48) {
  if (!roots.length) return null;
  const now = bestOf(
    roots.filter((m) => m.perfect),
    stackValue,
  );
  if (now) return { ...now, reason: 'clear', plan: [now] };

  const result = shortFinish(view, 4, budget);
  if (result.status === 'solved') {
    return { ...result.plan[0], reason: 'finish', plan: result.plan };
  }
  const opening = fromBook(view);
  if (opening) return { ...opening.plan[0], reason: opening.name, plan: opening.plan };

  const rate = (m) => masterValue(m, view.chain ?? 0) - 1.5 * Math.max(...m.stats.heights);
  return {
    ...bestOf(roots, rate),
    reason: result.status === 'limit' ? 'limit' : 'stack',
    plan: [],
  };
}
