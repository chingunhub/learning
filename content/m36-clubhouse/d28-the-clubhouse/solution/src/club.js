import { body } from './stickers.js';

export function deliveries(limit = 24) {
  const seen = new Map();

  return function submit(packet, seat) {
    if (!seat?.name || !seat.scope || packet?.scope !== seat.scope) return { status: 'closed' };
    const key = packet.key;
    if (typeof key !== 'string' || !/^[a-zA-Z0-9_-]{1,48}$/.test(key)) return { status: 'invalid' };
    const slot = JSON.stringify([seat.scope, seat.name, key]);
    if (seen.has(slot)) return { status: 'saved', id: seen.get(slot) };
    if (seat.muted) return { status: 'muted' };
    const data = body(packet.body);
    if (!data) return { status: 'invalid' };
    const wait = seat.cost();
    if (wait) return { status: 'wait', wait };
    const id = seat.append(seat.name, data);
    seen.set(slot, id);
    if (seen.size > limit) seen.delete(seen.keys().next().value);
    return { status: 'saved', id };
  };
}
