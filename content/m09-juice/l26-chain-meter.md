---
title: 'A meter that heats up, and breaks'
minutes: 10
---

A call-out is a moment. A combo and a back-to-back chain are **ongoing**: they sit there, growing, for as long as the player keeps them alive, and the tension is in knowing they could end with the next piece. This step shows both beside the well. The chain's number gets bigger, hotter and shakier the longer it runs, and when it breaks, it shatters.

## Two kinds of thing on screen

Before any drawing, it's worth seeing that these are two different problems.

| Question | A meter | A shatter |
| --- | --- | --- |
| What it shows | Something that **is** true: the chain is 5 | Something that **happened**: the chain just broke |
| Where the truth is | In the game, right now | In a note, read once |
| How it's drawn | Straight from the game, every frame | As effects, with an age and a life |
| What it remembers | Nothing | Where each shard is, and how fast it's going |

A meter needs no effect object at all. The game already knows the combo and the chain. Each frame, a function reads them and paints. There is nothing to add, age or remove, and nothing that can get out of step with the game.

The shatter is the other kind. It's a moment, so it comes from the note you added in step 24, the field that says how long a chain was when it broke.

```quiz
Q: The combo counter should always show the game's current combo. How should it be drawn?
- [ ] As an effect: add one to `fx.items` whenever the combo changes
- [x] Straight from `game.combo`, every frame
- [ ] Once, when the game starts
> The game already holds the number. Reading it each frame can never be wrong or out of date. An effect would be a second copy of the truth that has to be kept in step with the first.
```

## Turning a number into a look

The chain's length drives three things: how big its number is, what colour it is, and how much it shakes. Each one is a tiny function from a count to a value, and each has the same shape: **grow, then stop**.

| Effect | Short chain | Longer | Limit |
| --- | --- | --- | --- |
| Size | 18 px at a chain of 2 | 2 px more for each clear | 34 px |
| Shake | None at 2 | Half a pixel more for each clear | 4 px |
| Colour | Warm yellow | Hotter every three clears | Red |

The "then stop" matters as much as the growing. Without a limit, a chain of 60 would be a number 134 pixels tall, shaking 29 pixels each way. Limits like these are called **clamping**, and you've been doing it since step 3 with `Math.min`:

```js
Math.min(14 + chain * 2, 34); // grows by 2 each time, and never passes 34
```

`Math.max` clamps from the other side. A shake that starts at a chain of 3 would be negative for a chain of 2, so:

```js
Math.max(chain - 2, 0); // 0 for a chain of 2 or less, then 1, 2, 3 …
```

Put the two together and a value is held between a floor and a ceiling.

The colour is a table, like so much else in your game. The only work is choosing the index, and making sure it never runs off the end of the list:

```js
Math.min(Math.floor(chain / 3), CHAIN_COLORS.length - 1);
```

```quiz
Q: The size is `Math.min(14 + chain * 2, 34)`. How big is the number for a chain of 20?
- [ ] 54 px
- [x] 34 px
- [ ] 14 px
> `14 + 20 × 2` is 54, and `Math.min` picks the smaller of 54 and 34. Past a chain of 10, the number has stopped growing. The colour and the shake have their own limits.
```

## Shaking

To make something shake, move it a little, differently, on every frame. You could use random numbers, and it would look like static: no rhythm, just noise. A wave looks alive.

`Math.sin` turns a steadily growing number into one that swings smoothly between -1 and 1, for ever. Feed it the time, and scale the result by how far you want the swing to go:

```js
const dx = shake * Math.sin(time / 37);
```

`time` is the milliseconds since the page opened. Dividing it slows the wave down. `shake` is the distance in pixels, from the function above, so a chain of 2 doesn't move at all and a long one rattles.

Use one wave for left-and-right and the number slides side to side. Use the same wave for up-and-down as well and it slides along a diagonal. Use two waves of **different** lengths and it never quite repeats, which is what reads as unstable:

```js
const dx = shake * Math.sin(time / 37);
const dy = shake * Math.cos(time / 53);
```

`Math.cos` is the same wave as `Math.sin`, starting a quarter of the way along.

Sample four frames. Change 53 to 37 and watch the offsets again. At equal rates the point starts tracing a circle. That's one reason a meter can feel too tidy.

```js trace
const shake = 4;
for (const time of [0, 16, 32, 48]) {
  const dx = shake * Math.sin(time / 37);
  const dy = shake * Math.cos(time / 53);
  console.log(time, dx, dy);
}
```

## The shatter: speed, and gravity

When a chain breaks, its number bursts into shards that fly out and fall. Each shard is an effect like the ones from the last step, with two extra facts: how fast it's moving sideways, and how fast it's moving up or down.

```js
{ kind: 'shard', x, y, vx: 0.12, vy: -0.2, color, age: 0, life: 700 }
```

`vx` and `vy` are speeds in pixels per millisecond. Moving the shard is the delta-time idea from step 3, in two directions:

```js
item.x += item.vx * dt; // speed × time = distance
item.y += item.vy * dt;
```

And gravity is the same idea, one level up. Speed changes position. Gravity changes **speed**:

```js
item.vy += FX_GRAVITY * dt; // falling gets faster and faster
```

A shard that starts by flying upwards has a negative `vy`. Gravity adds to it every frame, so it slows, stops for an instant at the top, and comes down. Three lines, and you have an arc.

Each shard needs a slightly different speed, or they'd all travel together as one. That's what the `random` in `createFx` has been waiting for. The effects use `fx.random()`, never `Math.random()` directly, for the reason the bag did in step 9: handed a pretend random, a shatter can be checked exactly.

```quiz
Q: A shard has `vy: -0.2` and gravity is `0.0015` per millisecond. After a frame of 100 ms, what is its `vy`?
- [ ] `-0.2`: speed doesn't change
- [x] `-0.05`: still going up, more slowly
- [ ] `0.15`: already falling
> Gravity adds `0.0015 × 100 = 0.15` to the speed: `-0.2 + 0.15` is `-0.05`. It's still rising, a quarter as fast. Another frame like that and it will be on its way down.
```

### How much does frame time matter?

Time in milliseconds keeps the units honest. There is still a small approximation. This drill uses the speed at the start of the frame to move each shard. Gravity acts **during** the frame too. One large step and ten short ones give the same final speed, with slightly different heights.

Try leaving the frame time at 100 ms and stopping halfway through. The amber path is the simple update you’ll write. Green is constant acceleration all the way through. Try the correction below, then see how close a 15 ms frame gets without it. The drill checks the simple update. The advanced studio uses a curve sampled directly at any age.

```viz shatter
{}
```

Next you'll write the three small look functions, the meters, and the shatter. In the preview, build a chain with the **Quad** button, watch it heat up, then end it with **Easy clear**.
