---
title: "A circle on a wide screen"
minutes: 11
---

You've been drawing the sky by moving a paintbrush across a canvas. This time we'll put the player underwater. A jellyfish drifts by the well. Its cap, called a bell, is almost transparent. You can see a little light through it, much more where the skin folds, and almost none in the water around it.

Try asking about **one** of those pixels. Where is its centre? How far is that point from the skin? How much light should you see there?

Answer those three questions for every pixel and you can make a picture. First we'll do it in familiar JavaScript. Then we'll give a much larger version of the job to the graphics processor.

## Find the sample

Draw a square one unit wide. Mark its left side 0 and its right side 1. Where would you put a dot to represent the **middle** of that square?

Halfway between, at 0.5. Column 1 has its centre at 1.5 and so on. The edges of an image 8 pixels wide are 0 and 8. Its middle is 4, between two samples.

```js trace
const width = 8;
const centres = [];
for (let col = 0; col < width; col++) {
  const centre = col + 0.5;
  centres.push(centre - width / 2);
}
console.log(centres);
```

Change the width to 7. Which sample lands at zero? A useful property of both versions is that each pair on opposite sides has the same distance from the centre.

## Which way is up?

In our game, larger row numbers go **down** the screen. WebGL normally gives a fragment shader its position measured **up** from the bottom left. A fragment is a candidate contribution to a pixel. With one big triangle covering the screen and no extra samples, you can think of one shader invocation per pixel.

To agree about the height of a point, we can measure how far its centre is **above** the middle. Row 0 has a centre half a pixel down from the top. On a 6 pixel high canvas its distance above the middle is `3 - 0.5`.

```viz sample-point
{}
```

## Keep the bell round

We need distances that make sense after a resize. Imagine moving one tenth of an image to the right, then one tenth of it up. On a wide screen, the first move went further.

Divide **both** distances by the height. One unit now spans the height of the picture, in either direction. A circle with a radius of .2 will be 40 pixels across on a picture 100 pixels high, whatever its width.

```quiz
Q: On a 200 × 100 picture we set x to the horizontal offset divided by 200 and y to the vertical offset divided by 100. What happens to a circle with radius .2?
- [ ] It remains circular
- [x] It stretches to twice the width of its height
- [ ] It becomes twice as tall as it is wide
> A horizontal offset of 40 pixels and a vertical offset of 20 now both measure .2. Give them the same divisor.
```

## A soft edge

Measure a distance `d` to the centre and subtract the radius. Inside, the answer is negative. On the edge it's zero. Outside, it's positive. That's a **signed distance**, with the sign convention we'll use underwater.

A sharp cutoff makes a small moving shape twinkle as it crosses the pixel centres. Give the edge a small width instead. Turn this signed distance into a fraction, then ease it.

| Distance from the edge | Ink |
| --- | ---: |
| One feather width or more inside | 1 |
| Exactly on the edge | .5 |
| One feather width or more outside | 0 |

You already used a similar test to [join soap bubbles](/learn/m18/l8-film). There you measured depth into a shape. This time positive values point outwards. Check which direction gets brighter **before** you ease the number.

In the next preview, start with a very small image. Choose one of the squares and check its coordinates by hand. Then raise the resolution without changing the radius.
