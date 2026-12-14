export function resolve(state, plans) {
  // TODO: Settle all crate claims before committing any actor.
  return { actors: state.actors.slice(), crates: state.crates.slice() };
}
