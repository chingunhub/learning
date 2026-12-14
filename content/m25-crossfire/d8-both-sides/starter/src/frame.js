import { receive, settle } from './settle.js';

export function frame(seats, turns, ms, resolve = settle) {
  // TODO: decide all outcomes from old queues. Only then deliver.
  return [];
}

export function verdict(seats) {
  // TODO: still going, one survivor, or a draw?
  return null;
}
