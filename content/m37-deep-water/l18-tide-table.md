---
title: "A wave stored as four bytes"
minutes: 12
---

Look at the tentacles now. Each strand curls a little differently. What would make all of them bend with the water?

We already wrote a function for a travelling wave. The sky painter called `ribbon` for one vertical sliver of sky at a time. Use the same curve, but turn the picture on its side. Now the first sample sits near the bell and the last is down by the tips. A wave moving through the strip travels along a tentacle.

There is a catch. The shader can't call a JavaScript function inside `sky.js`. We could write the curve all over again in GLSL. Or we could give the shader the **answers** to a carefully chosen set of questions.

## Send a little picture

A 1-pixel-high image is a useful table. Every pixel in it has space for four numbers. What if we stored the heights of our three waves in the red, green and blue channels? We won't display this image as part of the game. The shader will read those numbers and use them to **move** something.

```viz pack-waves
{}
```

Change the sample count. With only a few samples, the reconstructed curve misses whole crests. At a high enough density it comes very close. A smoother curve can get away with fewer samples than a tight ripple.

## A typed array

An ordinary JavaScript array can hold a mixture of values. A `Uint8Array` has a specific job. Each slot stores **one unsigned byte**, a whole number from 0 to 255.

```js trace
const bytes = new Uint8Array(4);
bytes[0] = 1.8;
bytes[1] = 256;
bytes[2] = -1;
bytes[3] = 255;
console.log(...bytes);
```

Try to predict the result. A byte array can throw away a fraction or wrap around the end of its range. Neither is the behaviour we want from a smooth lighting effect. Keep our values in 0 through 1, scale by 255 and round **before** storing them.

| Sample | Red | Green | Blue | Alpha |
| --- | ---: | ---: | ---: | ---: |
| 0 | 0 | 1 | 2 | 3 |
| 1 | 4 | 5 | 6 | 7 |
| 2 | 8 | 9 | 10 | 11 |

Read those numbers as **addresses** in the array. At sample `i` the first slot lives at `4 * i`. The other three follow it.

```quiz
Q: A strip holds 64 bytes, with four channels per sample. At which index does the last sample begin?
- [ ] 63
- [x] 60
- [ ] 16
> The strip holds 16 samples. The last one is number 15, occupying slots 60 through 63.
```

## One allocation, many frames

You can make an array for 256 samples with `new Uint8Array(256 * 4)`. That's just 1024 bytes. The interesting saving comes from doing it once and overwriting those same slots for every new frame.

The wave always receives a position halfway through an interval. A two-sample strip has sample centres at .25 and .75. Remember the half-pixel trick from the first drill in this chapter?

In the preview, scrub time with the heat held steady. Watch the three curves in the chart. They're your data on the processor running JavaScript. In the next drill we'll move them to the graphics processor and see the tentacles catch the current.
