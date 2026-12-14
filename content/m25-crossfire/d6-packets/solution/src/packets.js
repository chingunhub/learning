export function waiting(queue) {
  return queue.reduce((sum, packet) => sum + packet.lines, 0);
}

export function cancel(queue, power) {
  const pending = [];
  let outgoing = power;
  for (const packet of queue) {
    const spent = Math.min(outgoing, packet.lines);
    outgoing -= spent;
    if (spent < packet.lines) pending.push({ ...packet, lines: packet.lines - spent });
  }
  return { pending, outgoing, cancelled: power - outgoing };
}

export function collect(queue, ms, cap = 6) {
  const pending = queue.map((packet) => ({ ...packet }));
  const holes = [];
  while (pending.length && pending[0].at <= ms && holes.length < cap) {
    const first = pending[0];
    holes.push(first.gap);
    first.lines--;
    if (first.lines === 0) pending.shift();
  }
  return { pending, holes };
}
