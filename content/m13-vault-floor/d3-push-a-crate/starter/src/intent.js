import { destination } from './walk.js';

export function propose(room, state, actor, command, open = []) {
  // TODO: Describe the planned step and any crate push. Keep the input world intact.
  const from = state.actors[actor];
  return { from, to: from, push: null };
}
