import { TYPES } from './random.js';

// In all three functions, `random` is a function that returns a number from 0 up to
// (not including) 1, like Math.random. Use the one you're given, never Math.random itself.

// A new array with the same items in a random order. `items` is not changed.
export function shuffle(items, random) {
  const list = [...items]; // a copy, so the original keeps its order
  // From the last position back to the second: swap with a random position at or before it.
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1)); // a whole number from 0 to i
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// Top the queue up: while it holds fewer than seven pieces, add a whole shuffled bag at the back.
export function fillQueue(queue, random) {
  while (queue.length < TYPES.length) {
    // The dots spread the bag out: seven items are pushed, not one array.
    queue.push(...shuffle(TYPES, random));
  }
}

// Take the next piece letter from the front of the queue, topping the queue up first.
export function takeNext(queue, random) {
  fillQueue(queue, random);
  return queue.shift();
}
