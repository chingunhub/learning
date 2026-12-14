export function rules(book) {
  function blocked(a, b) {
    // TODO: Check both directions of this pair.
  }
  function block(who, other, on) {
    // TODO: Change just one person's own decision.
  }
  function report(who, post) {
    // TODO: Save a copy of one eligible post.
  }
  function resolve(who, id, choice) {
    // TODO: Only the host may review a pending report.
  }
  function restore(who, name) {
    // TODO: Only the host may end an existing mute.
  }
  return { blocked, block, report, resolve, restore };
}
