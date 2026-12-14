import { choose } from './choose.js';
import { box } from './box.js';
import { chase } from './chase.js';
import { pack } from './patterns.js';

export function refine(view, style, roots, pick) {
  if (
    pick.perfect ||
    (pick.spin === 'full' &&
      pick.piece.type === 'T' &&
      pick.cleared >= (style === 'master' ? 2 : 1))
  )
    return pick;
  const room = view.room ?? view.grid.length - pack(view.grid).length;
  const danger = !view.active && (view.incoming ?? 0) + 6 >= room;
  if (danger || room < 7) return pick;
  if (style === 'perfect') {
    if (pick.reason === 'finish') return pick;
    const plan = box(view, roots);
    if (plan?.reason === 'solve') return plan;
    if (['PCO', 'Grace'].includes(pick.reason)) return pick;
    return plan ?? pick;
  }
  if (style === 'master') {
    return chase(view, roots, 3, 5, 18) ?? chase(view, roots, 2, 4, 10) ?? pick;
  }
  if (style === 'speed' && pick.cleared !== 4) {
    return chase(view, roots, 2, 3, 8) ?? pick;
  }
  return pick;
}

export function expert(view, face, settings = {}) {
  function consider(board, style, roots, pick) {
    const idea = settings.searches === 0 ? pick : refine(board, style, roots, pick);
    return settings.consider ? settings.consider(board, style, roots, idea) : idea;
  }
  const prev = view.tactic;
  const aware =
    face === 'adaptive' && prev?.pursue ? { ...view, tactic: { ...prev, age: 0 } } : view;
  const decision = choose(aware, face, { ...settings, consider });
  if (decision?.intent) {
    const pursue = ['solve', 'PCO', 'Grace', 'finish', 'triple', 'double'].includes(
      decision.reason,
    );
    decision.intent = { ...decision.intent, pursue };
  }
  return decision;
}
