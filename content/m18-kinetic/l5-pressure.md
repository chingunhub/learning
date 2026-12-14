---
title: "How tense should a counter get?"
minutes: 8
---

Watch a bot play for long enough and something happens to a counter. It goes past every number the designer tried.

At B2B 2 a gentle pulse is plenty. At 20 you'd like the badge to look as if it can barely hold together. At 200 it still has to fit beside the well. The number inside it has to stay easy to read.

## Fast growth with a ceiling

What if the first point matters a lot and every extra point matters a bit less? Divide a count by that same count plus a constant.

```js trace
for (const n of [0, 1, 4, 8, 32, 100]) {
  const pressure = n / (n + 8);
  console.log(n, pressure);
}
```

| Chain | Fraction | Pressure |
| ---: | ---: | ---: |
| 0 | 0/8 | 0 |
| 2 | 2/10 | 0.20 |
| 8 | 8/16 | 0.50 |
| 24 | 24/32 | 0.75 |
| 72 | 72/80 | 0.90 |

That 8 is a design decision you can explain to another person. It's the count at which the badge reaches half power. The denominator always has eight more than the numerator, so even a record run stays inside the dial.

## Save the shake for the big numbers

Use pressure for the size of the badge. For the shake use pressure **squared**. When pressure is 0.2, the square is just 0.04. The badge can grow a little without starting to jitter immediately.

Try 2, 8 and 40. Pause at the same instant for each. How much of the available motion would you spend on a short chain?

```viz pressure
{}
```

```quiz
Q: Two players get to B2B 8. One plays at 60 frames per second, the other at 120. What should agree at exactly 450 ms?
- [x] The size, tilt and position of the badge
- [ ] How many times we have drawn it
- [ ] Which random value the browser picks next
> A pose described by time can be reconstructed at any frame rate.
```

## Make a rough edge without rolling dice

Try adding two waves. A wide slow one gives direction. A small quick one makes the edge uneven. Give them different periods. If the weights add to one, the sum still fits between −1 and 1.

```js trace
for (const time of [0, 50, 100, 50]) {
  const slow = Math.sin(time / 47);
  const fast = Math.sin(time / 13);
  const wave = .7 * slow + .3 * fast;
  console.log(time, wave);
}
```

There are two visits to 50 ms. Compare their samples. This is what lets a replay draw the same shake while you drag time backwards.

The point of repeatability is practical. You can pause the stage at the very frame the badge gets hard to read and fix it. With a fresh random number on every draw, the evidence disappears as soon as you repaint.

At the start of the drill, set **Start B2B** to 1, 8 and 40. You can see pressure in the jagged outline. Turn on **Still**. What information should the outline keep?
