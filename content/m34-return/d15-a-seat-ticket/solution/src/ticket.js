export function passes(make = () => crypto.randomUUID()) {
  const active = new Map();

  function issue(id) {
    const ticket = make();
    active.set(id, { ticket, until: null });
    return ticket;
  }
  function hold(id, until) {
    const row = active.get(id);
    if (!row || row.until !== null) return false;
    row.until = until;
    return true;
  }
  function claim(ticket, now) {
    for (const [id, row] of active) {
      if (row.ticket !== ticket || row.until === null || now >= row.until) continue;
      active.delete(id);
      return id;
    }
    return null;
  }
  function expire(now) {
    const gone = [];
    for (const [id, row] of active) {
      if (row.until !== null && now >= row.until) {
        active.delete(id);
        gone.push(id);
      }
    }
    return gone;
  }
  return { issue, hold, claim, expire, drop: (id) => active.delete(id) };
}
