---
title: "Let gravity have its turn"
minutes: 10
---

The piece is one tap from the cavity. Your gravity timer reads 480 ms. The next fall is due at 500. On the very next step you press Left.

What moves first?

## Make a rule about order

Try both orders over the little ledge. The square in this sketch takes one cell so you can follow the two collision checks without a rotation matrix. Predict its final column before you switch.

```viz replay-one-frame
{}
```

The same inputs can give two different answers. Once you've picked an order, every path through the program must respect it. The player, the recorder, the viewer and later the solver all need to agree.

Our lab always tries the key first. Then it advances time. Then it collects the landing. That's one call to `drive(world, key)`.

## Count a quiet step

In free play, `update(game, STEP)` adds time even if there was no movement. Revisit [the gravity loop](/learn/m01/l3-loop-and-gravity) if the remainder looks strange.

```js trace
let timer = 470;
let row = 6;
for (const key of [null, null, 'L']) {
  timer += 20;
  if (timer >= 500) {
    timer -= 500;
    row++;
  }
  console.log(key, row, timer);
}
```

The second call leaves ten milliseconds on the clock. Zeroing the timer throws those ten away. Skipping both quiet steps throws away forty. Either error can stay invisible for a while.

The real engine also handles lock delay, kicks, score and the next bag. Your job is to feed it the correct order and interval. A second gravity loop inside the recorder would make a different game.

## Listen for the landing

Pressing X asks for a hard drop. A piece can also settle under gravity with no key at all. How can you tell a lock happened in either case?

The engine produces a landing event. The supplied `collect(world)` drains the events, remembers the last landing and counts each lock once. It also finishes the short clear and entry waits so the next move is immediately available. The score and spin judgement still belong to Blockfall.

```quiz
Q: A free-play tape contains 25 quiet frames at the initial 500 ms gravity interval. Starting from zero, how many gravity steps should you see?
- [ ] None
- [ ] Twenty-five
- [x] One
> The calls to update add up to 500 ms. A keypress is optional.
```

## Stop the board, keep the clock

The supplied world has an `autoFall` flag. In free play it is true. In the CPU duel you built earlier, a piece waits for its player to commit a turn. Imported duels keep that rule. A training puzzle also has no gravity and uses a fixed queue. You'll get time to look under an overhang. An idle frame still costs 20 ms on a race clock. The board simply stays still. A slide with S moves the piece down until it rests, leaving a turn available. A hard drop with X locks it.

In the next drill try **Wait 25** in both modes. Finish the Square puzzle, then try to drop again. Returning early for a finished world protects the last landing from the extra input.
