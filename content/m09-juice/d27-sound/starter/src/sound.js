import { SOUNDS } from './config.js';

// Sound: which sounds a landing makes, and playing them. Like the effects, this is not part of
// the game's rules. It reads the notes the game leaves and never touches `game`.

// The names of the sounds for one landing note, such as ['clear'] or ['quad', 'break'].
export function soundsFor(landing) {
  // TODO
}

// Play the sounds for every landing note in `events`, by calling beep(SOUNDS[name]) for each.
// Returns how many sounds were played. When `muted` is true, nothing is played.
export function playEvents(beep, events, muted) {
  // TODO
}
