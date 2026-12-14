---
title: 'Drill: the combo counter and the chain meter'
kind: forge
workspace: blockfall
env: node
summary: Draw the combo and the chain beside the well, make the chain's number grow, heat up and shake, and shatter it when the chain breaks.
focus: ['src/fx.js']
parts:
  - { title: "Grow the counter", file: src/fx.js, symbol: chainSize }
  - { title: "Draw the meters", file: src/fx.js, symbol: drawMeters }
  - { title: "Create the shards", file: src/fx.js, symbol: addLandingFx }
  - { title: "Move the shards", file: src/fx.js, symbol: updateFx }
  - { title: "Paint the shards", file: src/fx.js, symbol: drawFx }
readonly: ['src/config.js', 'src/random.js', 'src/panel.js', 'preview.js']
preview: preview.js
needs: [m09/l26-chain-meter, m09/l25-floating-effects]
---

Everything in this drill goes into your `src/fx.js`. Three tiny functions decide how a chain looks, one draws the meters, and the functions you wrote in the last drill learn about a new kind of effect, the shard.

To see it, use the preview's buttons. **Quad** sets up four rows and hands you a long piece: drop it (**Space**) and press the button again, and again. The chain grows with each one. **Easy clear** then sets up an ordinary double, which breaks it.

The numbers you need are in `src/config.js`: `METER_X`, `METER_Y`, `CHAIN_COLORS`, `FX_SHARD_LIFE` and `FX_GRAVITY`. The meters sit in the margin to the left of the well, so `METER_X` is negative.

## Your task

### 1. Three functions that turn a chain into a look

Add and export all three.

| Function | Returns | Examples |
| --- | --- | --- |
| `chainSize(chain)` | `14 + chain * 2`, and never more than `34` | 2 → 18, 5 → 24, 10 → 34, 50 → 34 |
| `chainShake(chain)` | `(chain - 2) * 0.5`, never less than `0` and never more than `4` | 2 → 0, 3 → 0.5, 6 → 2, 10 → 4, 50 → 4 |
| `chainColor(chain)` | The entry of `CHAIN_COLORS` at index `Math.floor(chain / 3)`, or the last entry if that's past the end | 2 → the first, 3 → the second, 9 → the fourth, 50 → the fourth |

### 2. `drawMeters(ctx, game, time)`

Add it and export it. `time` is the milliseconds since the page opened. Both meters are drawn with `ctx.textAlign` set to `'center'`.

| When | Draw |
| --- | --- |
| `game.combo` is 2 or more | The text `` `${game.combo} COMBO` `` at `(METER_X, METER_Y + 44)`, in `TEXT_COLOR` |
| `game.backToBack` is 2 or more | The label `'B2B'` at `(METER_X, METER_Y - 28)`, and the chain's number, both in `chainColor(chain)` |

The chain's number is the text `` `x${chain}` ``, in a font `chainSize(chain)` pixels tall, at:

```js
const shake = chainShake(chain);
const dx = shake * Math.sin(time / 37);
const dy = shake * Math.cos(time / 53);
// drawn at (METER_X + dx, METER_Y + dy)
```

A font with the size in it is a template string, such as `` `800 ${size}px system-ui, sans-serif` ``. Below a combo of 2, and below a chain of 2, that meter draws nothing.

### 3. A broken chain shatters, in `addLandingFx`

After the effects it already starts: if `landing.broke` is 2 or more, push `Math.min(landing.broke * 4, 32)` shards.

| Field | Value |
| --- | --- |
| `kind` | `'shard'` |
| `x`, `y` | `METER_X`, `METER_Y` |
| `vx` | `(fx.random() - 0.5) * 0.4` |
| `vy` | `-fx.random() * 0.35` |
| `color` | `chainColor(landing.broke)` |
| `age`, `life` | `0`, `FX_SHARD_LIFE` |

For each shard, call `fx.random()` for `vx` first and then for `vy`. Never call `Math.random()` here.

### 4. Shards move, in `updateFx`

For each shard, as well as ageing it, and in this order:

| Step | Line |
| --- | --- |
| Move sideways | `x += vx * dt` |
| Move up or down | `y += vy * dt` |
| Gravity | `vy += FX_GRAVITY * dt` |

Text and piece effects are aged as before and don't move.

### 5. Shards are painted, in `drawFx`

A shard is a square 4 pixels on a side, at `(x, y)`, in its `color`, with the same fade as every other effect. It doesn't rise: its own `x` and `y` are where it is.

## Try it in play

Turn on **Auto finish**. Alternate **T triple** and **Quad** a few times, then trigger **Easy clear**. Rewind in **Lab** to inspect the first frame where the number breaks apart. Does a bigger streak produce more shards without going over your cap?

## Hints

### Never more than, never less than
`Math.min(a, b)` gives the smaller of two numbers, which stops a value going above a limit. Which function stops one going below? For the shake you need both.

### The colour's index runs off the end
How long is `CHAIN_COLORS`, and what's the index of its last entry? Which of `Math.min` or `Math.max` keeps an index from passing that?

### Two meters, two ifs
Each meter has its own condition, and neither depends on the other. What does `drawMeters` do for a game with a combo of 5 and no chain?

### The number doesn't shake, or it flies off
What does `chainShake` return for a chain of 2? `Math.sin` only ever gives a number from -1 to 1: what's the furthest `dx` can be from zero?

### How many shards?
Four for each clear the chain had, up to a limit. And how many times does that mean calling `fx.random()`?

### Shards don't move
`updateFx` already has a loop that ages every effect. Where in it could three more lines go, and which effects should they apply to?

### Shards float upwards like the text
`drawFx` works out a `rise` for every effect. Does a shard use it?

### Old effects stopped working
After adding the shard code, do the text and piece effects still get everything they got before? Each kind has its own `if`.
