---
title: "Let the sky catch up"
minutes: 12
---

A combo can end the moment a piece lands. Should the whole night sky blink off on the same frame?

Put two numbers on a piece of paper. One is what the game is asking for. The other is how bright the sky actually is. When the first number jumps, the second has somewhere to go.

## Two signals, one target

A long combo or a long back-to-back run can each make the stage come alive. Use `pressure` from [the counter drill](/learn/m18/l5-pressure) for both. Pick the larger answer. An eight-step combo gives the same target as eight hard clears, and setting both to eight still leaves room to grow.

## Close half the distance

Pretend the target has jumped from 0 to 1. After 400 ms, brightness reaches .5. Another 400 ms takes it to .75. Each interval takes away half of the remaining gap.

| Time | Gap left | Brightness |
| ---: | ---: | ---: |
| 0 ms | 1 | 0 |
| 200 ms | about .707 | about .293 |
| 400 ms | .5 | .5 |
| 800 ms | .25 | .75 |

There's a whole family of intervals here. Raising .5 to the power `dt / 400` tells you how much of the gap to keep. Two 200 ms frames multiply their fractions together. You get the same result as one 400 ms frame.

```js trace
const current = 0.2;
const goal = 1;
const dt = 400;
const gap = goal - current;
const remaining = gap * .5 ** (dt / 400);
const next = goal - remaining;
console.log(next);
```

When the goal is lower, the gap is negative and the very same calculation works. We'll give the fade a longer half-life, 900 ms. That gives the player a moment to feel the loss.

Find the halfway point while the chain grows. Then switch to cooling, pick the same time, and see what remains. A slow fall gives the player time to enjoy what they built.

```viz sky
{}
```

```quiz
Q: A programmer moves 5% of the way to the target on every frame. What changes on a screen drawing twice as often?
- [ ] Nothing because the amount is a fraction
- [x] The sky follows the target faster in real time
- [ ] The target doubles
> The number of multiplications per second doubled. Use the elapsed time in the exponent.
```

## Draw a curtain of light

Consider a vertical strip at a fraction `x` across the screen. We want its bottom to rise and fall. A big wave gives a recognisable shape. A smaller ripple moving the other way stops the curtain looking like a rigid sheet of paper.

Adding a little time **inside** a sine slides the wave sideways. Multiplying **outside** changes how tall the wave is. The supplied painter fills a translucent streak upwards from your answer. It asks about three layers, indexed 0 to 2. Different phases keep the three colours from tracing a single line.

Change **Start B2B**. Watch the sky warm up. Now try **Break** and drop the square. The badge and the sky should disagree for a moment, then agree again.

```checkpoint
Q: You saw no gap between the two corners of mask 9. Which case should you check?
L: m18/l8-film
- [x] The union of two opposite circles
- [ ] The top strip
- [ ] A full tile
> Numerically adjacent masks need not have similar geometry. 9 is 1 plus 8.
---
Q: A spinning perfect clear makes two bursts in the same place. Where does the priority belong?
L: m18/l6-shards
- [ ] In the update that advances gravity
- [x] In the choice of launch cells
- [ ] In the alpha of the second burst
> Pick the first matching source once. You can then sample any frame independently.
---
Q: A display at 120 Hz makes the aurora wake twice as fast. What should its smoothing use?
L: m18/l10-weather
- [x] The fraction of a half-life covered by this frame
- [ ] A fixed step per picture
- [ ] The count of occupied corners
> Two small steps should equal one step covering their combined time while the target is fixed.
```
