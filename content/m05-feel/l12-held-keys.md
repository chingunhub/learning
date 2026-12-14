---
title: 'Holding a key down'
minutes: 12
---

Hold the left arrow in your game. The piece steps once, hesitates for what feels like an age, and then trundles across. That pause and that speed aren't yours. They belong to the keyboard settings of whoever is playing, and they were chosen for typing letters, not for steering a piece.

In this last step about feel, you take the timing back.

## What the keyboard does on its own

When a key is held, the operating system pretends you're pressing it again and again:

| Event | When | `event.repeat` |
| --- | --- | --- |
| `keydown` | The moment the key goes down | `false` |
| `keydown` | After a pause of about half a second | `true` |
| `keydown` | Then about 30 times a second, for as long as it's held | `true` |
| `keyup` | The moment the key comes up | |

The pause and the rate differ from one computer to the next, and the player can change them in their system settings. For a game that's two problems: you can't tune the feel, and the same game plays differently on different machines.

## Know what's held, and do the timing yourself

The fix is to stop treating a key as a stream of presses, and start treating it as something that is **down or up**.

| The browser tells you | You remember |
| --- | --- |
| `keydown`, not a repeat | "Left is held." Also move once, right now |
| `keydown`, a repeat | Nothing. Ignore it |
| `keyup` | "Left is no longer held" |

Then the game itself decides when a held key moves the piece again. And you already know how the game does anything "every so often": a **timer that saves up `dt`**. It's the drop timer from step 3, pointed sideways.

```compare
--- ✘ The keyboard decides
// Every keydown, repeats included,
// moves the piece.
// The pause and the speed are
// whatever this computer is set to.
--- ✔ The game decides
// keydown: move once, remember the direction.
// update: while a direction is held,
//         save up dt and pay for moves.
// keyup: forget the direction.
```

## Two numbers make the feel

A held direction has two timings, and good ones are much shorter than a keyboard's:

| Timing | What it is | A good start |
| --- | --- | --- |
| The **delay** | How long the key is held before the piece starts to run | 170 ms |
| The **interval** | While it's running, how often it moves a column | 50 ms |

> [!NOTE] The names players use
> If you read about falling-block games, you'll meet two abbreviations for these. The delay is called **DAS**, for "delayed auto shift". The interval is called **ARR**, for "auto repeat rate". Together with the soft drop speed they're known as a game's **handling**, and keen players tune them to the millisecond. You're about to build both.

The delay is there so that a quick tap moves exactly one column. Without it, every tap would risk a second step.

So the timer fills, and at 170 ms the first repeat fires. After that the piece should step every 50 ms, not every 170. One timer can do both, with a small trick in what you **subtract**:

```js trace
const game = { moveTimer: 140, repeatDelay: 170, repeatInterval: 50 };
const dt = 98;
let repeats = 0;
game.moveTimer += dt;
while (game.moveTimer >= game.repeatDelay) {
  game.moveTimer -= game.repeatInterval;
  repeats++;
}
console.log(repeats, game.moveTimer);
```

Follow it through with a delay of 170 and an interval of 50:

| Time held | `moveTimer` before | Reaches 170? | After |
| --- | --- | --- | --- |
| 160 ms | 160 | No | 160 |
| 170 ms | 170 | Yes: move | 120 |
| 220 ms | 170 | Yes: move | 120 |
| 270 ms | 170 | Yes: move | 120 |

The first move has to wait for the timer to climb all the way to the delay. Every one after that only has to climb back up by one interval. It's the same "pay and keep the change" as the drop timer, with a different price for the first step.

```quiz
Q: The delay is 170 ms and the interval is 50 ms. The player holds left for 300 ms and lets go. Counting the move on the first press, how many columns did the piece move?
- [ ] 2
- [ ] 3
- [x] 4
> One at once, on the press. Then repeats at 170, 220 and 270 ms. The next would have been at 320 ms, after the key came up.
```

Change one dial while keeping the other still. The first tick is the press. Each mark after it is a repeat request. The square stands for the piece.

```viz repeat
{}
```

## Which direction wins?

Players often roll from one arrow to the other, so for a moment both are down. A simple rule works well: **the last key pressed wins**.

| The player… | The held direction is |
| --- | --- |
| Presses left | Left |
| Then presses right, still holding left | Right |
| Lets go of **right** | None |
| Lets go of **left** (which isn't the held one any more) | Unchanged |

So you store one thing, the direction: `-1` for left, `1` for right, `0` for none. Releasing a key only clears it if that key's direction is the one stored.

That number is handy: `-1` and `1` are exactly the `dCol` that `tryMove` wants.

```quiz
Q: The player holds left, presses right as well, then lets go of left. The stored direction is `1`. What should letting go of left do?
- [ ] Set the direction to `0`
- [x] Nothing: left isn't the held direction any more
- [ ] Set the direction to `-1`
> The piece is running right, and the right key is still down. Releasing a key only clears the direction when it's that key's own direction that is stored.
```

## Soft drop is a faster gravity

The down key gets the same treatment, and it's even simpler. Holding it doesn't need its own timer. It just makes gravity quicker while it's down:

```js
// Which price does a drop cost this frame?
const interval = game.softDrop ? /* the fast one */ : game.dropInterval;
```

`game.softDrop` is a flag: `true` on `keydown`, `false` on `keyup`. The rest of gravity doesn't change at all. It pays for drops out of the same timer, at a lower price.

There's a trap in "the same timer". At a slow level the timer may be holding nearly half a second when down is pressed. At the soft drop price that buys nine or ten rows in one frame, and the piece jumps. So the moment soft drop starts, the timer starts again from `0`. Only the first `keydown` counts as the start: a held key keeps sending `keydown`, and those mustn't keep emptying the timer.

Another thing to watch: if the game is already faster than the soft drop speed, holding down mustn't **slow it**. Take whichever interval is smaller. `Math.min(a, b)` does that.

## Why this belongs in `update`

Look at where the pieces of this ended up:

| Part | Job | Knows about time? |
| --- | --- | --- |
| The key handlers | Record what's held, and do the one move on the press | No |
| `update` | Turn "held for `dt` more milliseconds" into moves | Yes, through `dt` |

That's the split from step 3 once more. The handlers only know about events. `update` only knows about `dt`. And because of that, you can check a held key the same way the tests do, with no keyboard and no waiting: set the direction, call `update` with 300, and count the columns.

```quiz
Q: Your repeat logic lives in `update`, and the preview ignores the keyboard's own repeats. A player with their system set to a very slow key repeat plays your game. What do they get?
- [ ] Slow movement, as in every other program
- [x] Your timing, the same as every other player
- [ ] No repeat at all
> Their system's repeats arrive as `keydown` events with `repeat` set, and those are thrown away. The only things that reach your game are "went down" and "came up".
```

Next you'll add the held direction, the repeat timer and the soft drop flag. The preview has buttons to try a sluggish feel and a snappy one, so you can find the timing you like.

```checkpoint
Q: The guide shows a landing. After drawing it, the actual piece suddenly teleports there. What would you inspect first?
L: m05/l10-where-it-lands
- [x] Whether the search changed the live piece
- [ ] The canvas colour of the ghost
- [ ] The length of the next queue
> A search can slide a copy down the well. Only a real drop should commit the result.
---
Q: There is one lock reset left. A turn fails and then a slide succeeds while the piece rests on the floor. Which action spends the reset?
L: m05/l11-lock-delay
- [x] The slide
- [ ] The attempted turn
- [ ] Both actions
> The reset rewards a change to a resting piece. A refused turn leaves it alone.
---
Q: Press left, press right while left is held, then release left. Which direction should the game's repeat timer still serve?
L: m05/l12-held-keys
- [x] Right
- [ ] Left
- [ ] Neither
> The most recent direction wins in this chapter. Releasing the older key must leave it alone.
```
