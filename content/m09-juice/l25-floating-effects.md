---
title: 'Things that float and fade'
minutes: 9
---

Your game now knows what to call a landing. This step puts the words on screen, and sends a small copy of the piece drifting up from a spin. It's the lightest kind of animation there is, and nearly every effect in every game is built the same way.

## An effect is a thing with an age

A call-out that floats up and fades looks like motion. In code it's almost nothing: a small object that knows **how old it is** and **how long it lives**.

```js
{ kind: 'text', text: 'T-SPIN DOUBLE', x: 150, y: -10, age: 0, life: 1200 }
```

Two functions look after a list of these, and you've met both jobs before:

| Function | Job | It's like |
| --- | --- | --- |
| `updateFx(fx, dt)` | Add `dt` to every effect's age. Throw away the ones whose time is up | `update`, with its timers |
| `drawFx(ctx, fx)` | Paint each effect as it is right now | `drawGrid`: it only reads |

That's the split from step 3 again. One function changes data and never draws. The other draws and never changes anything.

```quiz
Q: A call-out has `age: 1200` and `life: 1200`. What should `updateFx` do with it?
- [ ] Keep it, fully faded, in case it's needed again
- [x] Remove it from the list
- [ ] Set its age back to 0
> An effect that has finished is invisible, and it would still be looped over on every frame for the rest of the game. Play for ten minutes and the list would hold hundreds of them. Finished effects are dropped.
```

## One number drives everything

You met this idea with the flash in step 20: how far through its life something is, as a number from 0 to 1.

```js
const progress = item.age / item.life; // 0 when it appears, 1 when it's gone
```

Everything you see comes from that one number:

| What | Formula | So it… |
| --- | --- | --- |
| How solid | `1 - progress` | Starts solid, ends invisible |
| How far it has risen | `FX_RISE * progress` | Starts where the piece was, ends 48 pixels higher |

Because position and fade are worked out fresh each frame **from the age**, the effect has no speed to keep track of, and it looks the same on every screen. A 144 Hz monitor just draws more in-between pictures of the same journey.

## Easing: fast, then gentle

Move something at a steady speed and it looks mechanical. Things in the real world set off quickly and settle, or start slowly and gather pace. Changing the *shape* of a movement like that is called **easing**, and it's one small function applied to the progress:

```js trace
function easeOut(p) {
  return 1 - (1 - p) * (1 - p);
}

for (const progress of [0, 0.25, 0.5, 1]) {
  console.log(progress, easeOut(progress));
}
```

At half life, how much of the distance has the text already covered? Compare that with the fraction of its opacity it has lost.

| `progress` | Steady | Eased |
| --- | --- | --- |
| 0 | 0 | 0 |
| 0.25 | 0.25 | 0.44 |
| 0.5 | 0.5 | 0.75 |
| 0.75 | 0.75 | 0.94 |
| 1 | 1 | 1 |

It still starts at 0 and ends at 1. In between it's ahead: by the half-way point of its life, an eased call-out has already done three quarters of its rise. That's what makes it pop up and then hang.

So the rise uses the eased number, and the fade uses the plain one:

```js
const rise = FX_RISE * easeOut(progress);
ctx.globalAlpha = 1 - progress;
```

```quiz
Q: With `easeOut`, how far has a call-out risen when a quarter of its life has passed?
- [ ] A quarter of the way
- [x] Nearly half way
- [ ] Three quarters of the way
> `1 - (1 - 0.25) × (1 - 0.25)` is `1 - 0.5625`, about 0.44. It covers almost half the distance in the first quarter of the time, which is what "fast, then gentle" means.
```

Scrub the two pieces through their 900 ms life. The dots mark equal steps in time. Both rise the same 48 pixels by the end. What changes halfway?

```viz rise
{}
```

## Effects are not rules

Where does the list of effects live? Not in `game`.

A floating call-out changes nothing about the game. It can't be collided with, it doesn't score, and if it were deleted mid-flight the game would carry on exactly the same. Things like that don't belong with the rules. They get an object of their own, `fx`, which the edge of the program owns:

| Question | `game` | `fx` |
| --- | --- | --- |
| Holds | The well, the piece, the score | Call-outs and floating pieces in flight |
| Changed by | The rules | `addLandingFx` and `updateFx` |
| If you lost it | The game is gone | Nothing that matters |

The two meet in one place, once a frame. The notes from the last step are taken from the game, and each landing note is handed to the effects:

```js
for (const event of takeEvents(game)) {
  if (event.kind === 'landing') addLandingFx(fx, event);
}
```

That's the pay-off for the notes. The rules never heard of an effect, and the effects never reach into the rules.

## What a landing starts

| The note says | The effect |
| --- | --- |
| A spin, mini or full | A half-size copy of the piece, in its own colour, floating up from where it locked |
| A perfect clear | The words **PERFECT CLEAR** |
| Other landings with a name | The first line of `describeLanding` |

### Give words their own space

A spin double might arrive with three other facts. Four lines rising out of the stack hide the exact cells the player needs to read. Another clear half a second later makes the two lists run into each other.

The event still has every fact. Give the headline a strip **above** row zero. A negative `y` makes sense there because the drawing code moves the origin down before calling you. The next drill will give the counters their own space too.

Think about what should survive a second landing.

- A new named clear should replace just the earlier text. Use the same `filter` idea you used for expired effects, this time checking `kind`.
- A quiet landing has nothing new to say. Let the old caption finish fading.
- A copy of a spinning piece can keep flying while the next headline starts.

The floating piece is why the note carries the piece's `shape` and `color`. By the time the effect is drawn, the piece itself is long gone into the grid.

## Drawing order, and the pen

Effects are painted late: after the well and the pieces, so they float in front, and before the pause overlay, so a pause still covers the well.

And one more time, because it bites everyone: `drawFx` changes `globalAlpha` for every single effect. When it's finished, it puts it back to `1`.

```quiz
Q: The effects list lives in `fx`, not in `game`. What does pausing the game do to a call-out that's half-way up?
- [ ] It keeps floating, because effects aren't part of the game
- [x] That depends on whether whoever runs the loop keeps calling `updateFx` while paused
- [ ] It vanishes
> `update` does nothing while paused, and it never touched the effects anyway. Whether effects freeze with the game is a choice made at the edge, by the code that calls `updateFx`. Both choices are reasonable.
```

Next you'll write the five small functions. The preview already takes the notes and hands them over: once your functions exist, the words appear.
