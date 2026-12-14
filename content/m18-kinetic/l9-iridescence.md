---
title: "Paint light on a curved rim"
minutes: 11
---

The bubbles have a shape now, but the material looks like cut paper. Try to find a place on the edge where the light should be brightest. Does the bright patch need to know the colour of the block?

Our brush already knows the pigment. Your job is the extra light caught by the film.

## Which way is the rim facing?

Imagine measuring the depth a hair to the left and to the right of a sample. If the right side goes deeper, the outside faces left. Make a second pair of measurements up and down. Those differences give you an arrow. The brush scales the arrow to length one. This is a **normal**.

At a perfectly flat spot the arrow can be zero. That's fine. A flat spot needs no directed glint.

Put the light above and to the left. In canvas coordinates a unit arrow pointing that way is `(-.6, -.8)`. Multiply matching coordinates and add. This is the dot product. When the normal points straight at the light we get `.36 + .64 = 1`. On the far side we get −1. Clip negative values to zero.

```quiz
Q: The outward arrow is (0, 1). Which way is it pointing and how much direct light does it catch?
- [x] Downwards, zero
- [ ] Upwards, .8
- [ ] Downwards, .8
> Canvas y grows downwards. The dot product is −.8, so it gets clipped away.
```

### Rotate a tiny mirror

Hold the light still and change only the direction of a little patch. Which of the four directions faces the source most directly? Which points straight away?

```js trace
const light = [-0.6, -0.8];
for (const [nx, ny] of [[-0.6, -0.8], [0, -1], [0.8, -0.6], [0.6, 0.8]]) {
  const facing = nx * light[0] + ny * light[1];
  console.log(facing, Math.max(0, facing));
}
```

The first number can be negative on the far side. The second spends no light there. Check the direction at right angles as well. That's where the reflection should be disappearing.

## Save the bright white for a small area

Use `Math.exp(-(x * x))` to make a smooth hill. At zero it's one. A little way away it's already small. Move that hill a few hundredths of a cell inside the edge, then squeeze it by multiplying the distance.

A narrow hill near the outside makes a thin rim. A second, slightly deeper hill multiplied by the eighth power of the facing term gives a bright curved reflection. The eighth power does something useful. A surface only halfway to facing the light contributes less than half of one percent.

The dashed arrow points towards the light. The amber arrow is the normal. Turn it, then change how far the sample sits inside the rim. Watch the intensity at the dot.

```viz glint
{}
```

## A very small rainbow

Red, green and blue don't have to peak at the same depth. Give them the same wave, but start each one a third of a turn later. This is an artistic approximation of the colours in a thin film. The exact physics isn't needed for a convincing glint.

Try **Perfect**. Pause just before the pieces separate. Switch **Bubbles** off and on. You should still be able to read where the gaps are, including on the side away from the light.
