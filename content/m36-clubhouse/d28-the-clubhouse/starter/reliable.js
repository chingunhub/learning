import { deliveries } from './src/club.js';

export function reliable(api) {
  const senders = new Map();
  api.submit = (packet, seat) => {
    if (!seat?.name) return { status: 'closed' };
    if (!senders.has(seat.name)) senders.set(seat.name, deliveries());
    const accept = senders.get(seat.name);
    return accept?.(packet, seat) ?? { status: 'invalid' };
  };
  return {};
}
