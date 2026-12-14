export function passes(make = () => crypto.randomUUID()) {
  const active = new Map();

  function issue(id) {
    // TODO: Replace this seat's record with a fresh connected ticket.
  }
  function hold(id, until) {
    // TODO: Only a connected seat may start its return clock.
  }
  function claim(ticket, now) {
    // TODO: Consume a valid ticket once and return the seat ID.
    return null;
  }
  function expire(now) {
    // TODO: Remove the expired records and return their IDs.
    return [];
  }
  return { issue, hold, claim, expire, drop: (id) => active.delete(id) };
}
