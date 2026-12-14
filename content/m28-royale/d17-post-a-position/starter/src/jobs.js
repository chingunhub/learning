import { snapshot } from './snapshot.js';
import { coach } from './tactics.js';

export function request(seat, ticket) {
  // TODO: Address and copied position.
}

export function answer(job) {
  // TODO: Search the copied position.
}

export function current(seat, job, reply) {
  // TODO: Is the same idle CPU still waiting for this decision?
  return false;
}

export function listen(port) {
  // TODO: Install a message handler in the worker.
}
