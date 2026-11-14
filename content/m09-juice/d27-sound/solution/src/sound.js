import { SOUNDS } from './config.js';

// Sound: which sounds a landing makes, and playing them. Like the effects, this is not part of
// the game's rules. It reads the notes the game leaves and never touches `game`.

// The names of the sounds for one landing note, such as ['clear'] or ['quad', 'break'].
export function soundsFor(landing) {
  // One sound for the landing itself: the most special thing about it wins.
  let main = 'lock';
  if (landing.perfect) main = 'perfect';
  else if (landing.spin !== 'none') main = 'spin';
  else if (landing.rows === 4) main = 'quad';
  else if (landing.rows > 0) main = 'clear';
  const names = [main];
  // And one more if this landing ended a chain that was on show.
  if (landing.broke >= 2) names.push('break');
  return names;
}

// Play the sounds for every landing note in `events`, by calling beep(SOUNDS[name]) for each.
// Returns how many sounds were played. When `muted` is true, nothing is played.
export function playEvents(beep, events, muted) {
  if (muted) return 0;
  let played = 0;
  for (const event of events) {
    if (event.kind !== 'landing') continue;
    for (const name of soundsFor(event)) {
      beep(SOUNDS[name]);
      played += 1;
    }
  }
  return played;
}
