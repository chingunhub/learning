---
title: "One sound per clear"
minutes: 10
---

Press Space. The stack drops instantly on your screen. An instant later the drop reaches Node. A little later still, two pictures arrive containing the same clear.

How many times should the speakers hit?

## You can redraw a board

If your drawing turns out to be wrong, you can paint another one. Take the last known picture, replay pending keys and start over.

Sound is different. After a kick drum has hit your ears, a better picture can't take it back. Let's tie sound, shake and flying pieces to **confirmed events**. A prediction is allowed to move the blocks early, but it will never produce the four-line fanfare.

```viz oneChime
{}
```

Play through the same deliveries with and without the filter. Pay particular attention to a picture with **two different events**. Both players can lock on the same tick. A timestamp alone can't tell them apart.

## A small memory on each side

The server gives every event in a round its own increasing ID. It keeps the last eight in order. That's enough for a recent burst without replaying the entire match on a late join. `effects.js` includes the tail in the first picture. Later updates with an event include its predecessor, if available.

The browser remembers just the highest ID seen in this round. Suppose we have played #6.

```js
// Received IDs    Heard
// 5 6             —
// 6 7 8           7 8
// 7 8 9           9
```

This trick relies on ordered delivery. If #8 really comes before #7, we'll skip #7 forever. That's an acceptable cost for a missing spark in this game. It would be a terrible way to calculate the score.

### A memory that never forgets

Use the overlapping pictures above. This version plays each ID once, but it plays the first picture too. How would you start a spectator in silence?

```js trace
const heard = new Set();
for (const ids of [[5, 6], [6, 7, 8], [7, 8, 9]]) {
  for (const id of ids) {
    if (heard.has(id)) continue;
    console.log("Hit", id);
    heard.add(id);
  }
}
```

Preload the Set with the first picture's IDs. Now imagine keeping every event for an hour. Our ordered IDs give us a cheaper option.

## Arriving late

A spectator going into a game at tick 3,240 shouldn't hear the last eight landings. We need the IDs anyway, or the *next* picture can still play old sounds. So we can **listen quietly**. Advance the counter, skip the speakers.

```quiz
Q: Your first picture is quiet and contains #7 and #8. A normal picture then carries #8 and #9. What plays?
- [ ] Both 8 and 9
- [x] Just 9
- [ ] Nothing until a new round starts
> Quiet changes what reaches the output. It still remembers every ID in the picture.
```

Try **Crossfire** in Play. Listen to the drop and watch the old colours break apart. A second client can produce a second sound in the same room. Mute one window in Setup if both are playing out of the same speakers.
