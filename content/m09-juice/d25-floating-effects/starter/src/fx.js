import { CELL, COLS, FX_CAPTION_Y, FX_PIECE_LIFE, FX_RISE, FX_TEXT_LIFE, TEXT_COLOR } from './config.js';
import { describeLanding } from './score.js';

// Effects: things that appear, float and fade. They are not part of the game's rules, so they
// live in an object of their own and never touch `game`.

// A fresh, empty set of effects. `random` is for effects that need luck: leave it out to use Math.random.
export function createFx(random = Math.random) {
  // TODO
}

// A curve for movement that starts fast and settles: 0 stays 0, 1 stays 1, and the middle is pulled up.
export function easeOut(progress) {
  // TODO
}

// A piece has landed. Show at most one caption above the well. Let floating pieces finish.
export function addLandingFx(fx, landing) {
  // TODO
}

// Move every effect on by dt milliseconds, and drop the ones that have finished.
export function updateFx(fx, dt) {
  // TODO
}

// Paint every effect as it is right now.
export function drawFx(ctx, fx) {
  // TODO
}
