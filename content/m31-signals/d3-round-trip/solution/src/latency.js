export function meter() {
  const pending = new Map();
  const recent = [];
  let serial = 0;

  function ping(now) {
    const id = ++serial;
    pending.set(id, now);
    if (pending.size > 12) pending.delete(pending.keys().next().value);
    return { kind: 'ping', id };
  }

  function reply(message, now) {
    if (message?.kind !== 'pong' || !pending.has(message.id)) return null;
    const ms = now - pending.get(message.id);
    pending.delete(message.id);
    if (!Number.isFinite(ms) || ms < 0) return null;
    recent.push(ms);
    if (recent.length > 9) recent.shift();
    const sorted = [...recent].sort((a, b) => a - b);
    const top = Math.floor(sorted.length / 2);
    const median = (sorted[top] + sorted[sorted.length - 1 - top]) / 2;
    const spread = sorted.at(-1) - sorted[0];
    return { ms, median, spread, samples: recent.slice() };
  }
  return { ping, reply };
}
