export function offers(make = () => crypto.randomUUID()) {
  const pending = new Map();

  function clear(id) {
    // TODO: Remove offers on either side of this player.
  }
  function sweep(now) {
    // TODO: Expire deadlines that have arrived.
  }
  function offer(from, to, now, allowed) {
    // TODO: Create one permitted outgoing invitation.
    return null;
  }
  function answer(who, key, yes, now, allowed) {
    // TODO: Consume only the recipient's response. Re-check both players.
    return null;
  }
  function list(id, now) {
    // TODO: Return safe copies of this player's current invitations.
    return [];
  }
  return { offer, answer, list, clear };
}
