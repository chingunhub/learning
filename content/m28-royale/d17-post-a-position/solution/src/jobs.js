import { snapshot } from './snapshot.js';
import { coach } from './tactics.js';

export function request(seat, ticket) {
  return { id: seat.id, version: seat.version, face: seat.face, ticket, view: snapshot(seat) };
}

export function answer(job) {
  const { id, version, ticket, view, face } = job;
  const pick = coach(view, face);
  return { id, version, ticket, pick };
}

export function current(seat, job, reply) {
  return (
    !seat.human &&
    !seat.game.over &&
    !seat.program &&
    seat.id === job.id &&
    job.id === reply.id &&
    seat.version === job.version &&
    job.version === reply.version &&
    job.ticket === reply.ticket
  );
}

export function listen(port) {
  port.onmessage = (event) => port.postMessage(answer(event.data));
}
