import { TYPES } from './random.js';

export function shuffle(items, random) {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * i);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function fillQueue(queue, random) {
  while (queue.length < TYPES.length) {
    queue.push(...shuffle(TYPES, random));
  }
}

export function takeNext(queue, random) {
  fillQueue(queue, random);
  return queue.shift();
}
