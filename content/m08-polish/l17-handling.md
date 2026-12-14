---
title: 'Handling: DAS, ARR and instant'
minutes: 9
---

Your game is finished. This part is about the distance between finished and **polished**: six small things that players who love this kind of game would notice were missing.

The first is about the settings from step 13. You built them. Now you'll give them their proper names, and make them work at the extreme that fast players actually use.

## Three numbers with names

In step 13 you gave the game a delay and an interval for held directions, and a faster gravity for the down key. Players call this group of settings **handling**, and each has a name:

| Name | Stands for | In your game | What it sets |
| --- | --- | --- | --- |
| **DAS** | Delayed auto shift | `game.repeatDelay` | How long left or right is held before the piece starts to run |
| **ARR** | Auto repeat rate | `game.repeatInterval` | While it runs, the time per column |
| **Soft drop speed** | | `SOFT_DROP_INTERVAL` | While down is held, the time per row |

Different players want very different numbers:

| Player | DAS | ARR | Soft drop | How it feels |
| --- | --- | --- | --- | --- |
| New to the game | 170 ms | 50 ms | 50 ms | Calm. You can see every step |
| Experienced | 110 ms | 20 ms | 20 ms | Quick, still step by step |
| Fast | 100 ms | **0 ms** | **0 ms** | The piece is simply at the wall, or on the floor |

That last row is the interesting one. An ARR of `0` doesn't mean "very fast". It means **instant**: once the delay has passed, the piece is against the wall in the same frame.

## Zero breaks the loop

Look at the repeat loop you wrote, and put `0` in for the interval:

```js
while (game.moveTimer >= game.repeatDelay) {
  game.moveTimer -= game.repeatInterval; // minus 0
  tryMove(game, 0, game.moveDir);
}
```

The timer has reached the delay. The loop takes `0` off it. It has still reached the delay. The loop never ends, and the browser tab freezes.

```quiz
Q: Why does the repeat loop never finish when the interval is 0?
- [ ] Because `tryMove` keeps succeeding
- [x] Because the timer never goes down, so the loop's condition stays true
- [ ] Because 0 is not a valid number of milliseconds
> The loop only stops when the timer drops below the delay, and subtracting 0 never lowers it. Whether the moves succeed or not makes no difference: a piece stuck against a wall would loop for ever too.
```

This is a general lesson about limits. A rule that works for every positive number can fall apart at exactly zero, because "do it every 0 milliseconds" isn't a faster version of the same thing. It's a **different** thing, and it needs to be said in its own words.

We can inspect the bug safely by giving the loop only three attempts. What will the fourth test say?

```js trace
let saved = 225;
const price = 0;
for (let probe = 0; probe < 3; probe++) {
  console.log(saved >= 170);
  saved -= price;
}
```

A positive price steadily drains the timer. With zero, the test can keep succeeding without any progress. A loop needs **something that changes towards its exit**.

## Saying "instant" in its own words

What does an instant repeat mean for the piece? **Keep moving until a move is refused.**

You have just the tool. `tryMove` returns `true` when the piece moved and `false` when it didn't, so a loop can use it as its own condition:

```js
while (tryMove(game, 0, game.moveDir)) {
  // nothing to do in here: the move is the work
}
```

That loop always ends. Every turn round it moves the piece one column, and the well is only ten columns wide.

So the repeat has two branches now:

| `game.repeatInterval` | Once the delay has been reached |
| --- | --- |
| Above `0` | Pay for repeats out of the timer, as before |
| Exactly `0` | Slide until refused. Leave the timer at the delay, so it can't grow without end |

Try comparing instant movement with a very short interval. Stop exactly on the first repeat and switch between 0 and 5.

```viz instant
{}
```

## The same for soft drop

Soft drop has the same limit. With a soft drop interval of `0`, holding down should put the piece on the stack **at once**.

You have a tool for that too: `dropDistance`. Move the piece down by that many rows in one go.

One thing an instant soft drop must **not** do is lock the piece. That's the difference between it and a hard drop:

| Action | Where the piece goes | Does it lock? |
| --- | --- | --- |
| Hard drop | To the floor, at once | Yes, at once |
| Instant soft drop | To the floor, at once | No. The lock delay runs, and the piece can still be moved or turned |

Fast players use exactly this: drop, slide under an overhang, lock. To let the speed be set, it moves onto the game object next to the others, as `game.softDropInterval`.

```quiz
Q: A game has `softDropInterval: 0`. The player holds down, and the piece is on the stack in one frame. They then press left, and there's room. What happens?
- [ ] Nothing: the piece locked when it landed
- [x] The piece slides left, and the lock wait starts again
- [ ] The piece jumps back up
> An instant soft drop only moves the piece. It's resting now, so the lock timer is running, and a move that works restarts it, as in step 12.
```

## A held direction outlives the piece

Here's something you already have, and may not have noticed. Hold right, and keep holding while the piece locks. The next piece appears, and runs right **without waiting for the delay again**.

That's because the held direction and its timer live on the game, not on the piece. Nothing resets them when a piece lands. Players rely on this: they hold a direction through the lock so the next piece is at the wall straight away. With an instant repeat, it's there in its first frame.

It wasn't planned, and it's the right behaviour. It came for free from keeping "what the player is holding" separate from "the piece in play".

```quiz
Q: With DAS at 100 ms and ARR at 0, the player holds left for a full second while a piece locks and the next one appears. Where is the new piece after its first `update`?
- [ ] One column left of where it appeared
- [ ] Where it appeared: the delay starts again for each piece
- [x] Against the left wall
> The timer is long past the delay, and it wasn't reset by the landing. The first update slides the new piece until a move is refused.
```

Next you'll add the two instant branches and move the soft drop speed onto the game. The preview has three handling presets to switch between, including the instant one.
