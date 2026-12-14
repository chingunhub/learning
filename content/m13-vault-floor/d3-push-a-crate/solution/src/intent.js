import { destination } from './walk.js';

export function propose(room, state, actor, command, open = []) {
  const from = state.actors[actor];
  const to = destination(room, from, command, open);
  const stay = { from, to: from, push: null };
  if (to === from) return stay;
  if (!state.crates.includes(to)) return { from, to, push: null };

  const beyond = destination(room, to, command, open);
  if (beyond === to || state.crates.includes(beyond) || state.actors.includes(beyond)) return stay;
  return { from, to, push: { from: to, to: beyond } };
}
