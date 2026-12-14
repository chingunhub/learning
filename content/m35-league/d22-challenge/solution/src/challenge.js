export function offers(make = () => crypto.randomUUID()) {
  const pending = new Map();

  function clear(id) {
    for (const [key, offer] of pending) {
      if (offer.from === id || offer.to === id) pending.delete(key);
    }
  }
  function sweep(now) {
    for (const [key, offer] of pending) {
      if (now >= offer.until) pending.delete(key);
    }
  }
  function offer(from, to, now, allowed) {
    sweep(now);
    if (from === to || !allowed(from, to)) return null;
    for (const current of pending.values()) {
      if (current.from === from || (current.from === to && current.to === from)) return null;
    }
    const key = make();
    pending.set(key, { key, from, to, until: now + 20000 });
    return key;
  }
  function answer(who, key, yes, now, allowed) {
    sweep(now);
    const invite = pending.get(key);
    if (!invite || invite.to !== who || typeof yes !== 'boolean') return null;
    pending.delete(key);
    const { from, to } = invite;
    if (!yes || !allowed(from, to)) return null;
    clear(from);
    clear(to);
    return [from, to];
  }
  function list(id, now) {
    sweep(now);
    return [...pending.values()].filter((o) => o.from === id || o.to === id).map((o) => ({ ...o }));
  }
  return { offer, answer, list, clear };
}
