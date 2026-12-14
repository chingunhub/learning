import { request, current } from './jobs.js';

export function queue() {
  const slots = new Map();
  let ticket = 0;

  function ask(seat) {
    if (seat.human || seat.game.over || seat.program) return;
    const slot = slots.get(seat.id);
    if (slot && slot.seat === seat && slot.job.version === seat.version) {
      if (!slot.ready) return;
      slots.delete(seat.id);
      return slot.pick;
    }
    slots.delete(seat.id);
    slots.set(seat.id, { seat, job: request(seat, ++ticket), sent: false, ready: false });
  }

  function next() {
    for (const [id, slot] of slots) {
      if (!current(slot.seat, slot.job, slot.job)) {
        slots.delete(id);
        continue;
      }
      if (slot.sent) continue;
      slot.sent = true;
      return slot.job;
    }
  }

  function finish(reply) {
    const slot = slots.get(reply.id);
    if (!slot?.sent || slot.ready || !current(slot.seat, slot.job, reply)) return false;
    slot.ready = true;
    slot.pick = reply.pick;
    return true;
  }

  return { ask, next, finish };
}
