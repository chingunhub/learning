// Sources of randomness. Supplied and read-only.

export const TYPES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

// A random function with a memory: the same seed always gives the same numbers,
// in the same order. Use it wherever you would use Math.random.
//
//   const random = createRandom(42);
//   random(); // a number from 0 up to (not including) 1
//
// You don't need to follow the arithmetic inside. It stirs the bits of one whole
// number each time it's called, and that number is all it remembers.
export function createRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The simple way of picking a piece: a roll of a seven-sided die. Your game uses it
// until the bag arrives in step 8, and it stays here afterwards so that nothing breaks.
export function randomType() {
  return TYPES[Math.floor(Math.random() * TYPES.length)];
}
