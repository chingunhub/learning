---
title: "Draw a surface from the inside out"
minutes: 15
---

Take a drawing tile from the previous lesson. Give its top left corner the position `(0, 0)` and its bottom right corner `(1, 1)`. We'll ask a question about every little sample in that square. **How far inside the bubble is it?**

## Begin with one corner

For a bubble at the top left, subtract the distance from the corner from the radius.

```js trace
const y = 0.3;
for (const x of [0, 0.25, 0.4, 0.5]) {
  const depth = .495 - Math.hypot(x, y);
  console.log(x, depth);
}
```

Find the first sample outside the bubble. Add two points between that x and the preceding one. How closely can you locate the edge with a handful of samples?

At the centre of that bubble you get .495. At the rim you get 0. Walk further out and you get a negative number. The sign gives you a picture. Keeping the number as well will let us light the rim in the next drill.

The radius is just under half a cell. Two circles across a diagonal leave room between them.

## Read the same question in a mirror

A bubble at the top right uses `1 - x` in place of `x`. At the bottom left you measure `1 - y`. This trick turns four drawings into one.

Imagine the two **diagonal** corners are occupied. A sample belongs to either bubble if it belongs to at least one. Take the **larger** of their two signed depths. Taking the smaller would keep only their intersection, which is empty.

```quiz
Q: A sample is .2 inside one bubble and .4 outside the other. What does a union return?
- [ ] −.4
- [ ] −.1
- [x] .2
> Positive means inside. The larger depth keeps any sample that belongs to either shape.
```

## Neighbours need a neck

For two at the top, draw a strip that dips in a little between the two centres. Its lower edge is a function of x. Subtract y from that height to get a signed answer.

```js trace
function neck(x) {
  return .495 - .094 * Math.sin(Math.PI * x) ** 4;
}
console.log(neck(0.2), neck(0.5), neck(0.8));
```

At the two ends, the result is the original radius. At the midpoint the strip narrows to .401. Turn this shape over by replacing y with `1 - y`. Turn it sideways by swapping the roles of x and y.

## Three corners leave a rounded notch

With three occupied corners it's easiest to think about the one that's missing. When the bottom right is missing, the shape should reach the left and upper sides and leave a rounded bite out of the lower right.

```js
function notch(x, y) {
  const dx = Math.max(0, .73 - x);
  const dy = Math.max(0, .73 - y);
  return Math.hypot(dx, dy) - .235;
}
```

At the right edge `dx` is zero. The answer changes sign when `y` is .495. That is exactly where the single bubble in the next tile expects the rim to be. **Adjacent tiles must agree at their common edge.** Even a pretty outline looks broken if a tile on the other side is using a different radius.

Tap inside the tile to place a sample. Try to predict its sign before changing the mask. Then move x to the right edge. Do the two shapes with a top edge agree there?

```viz probe
{}
```

## Let the stage ask the expensive questions once

A 58 by 58 texture has 3,364 samples. A busy well has hundreds of tiles, but just sixteen kinds of outline. The supplied brush in `film.js` saves one little depth map per mask. The next time it sees the mask it can use the same answers, even if the colour has changed.

Finish the drill and compare the active piece, the ghost and the locked surface. The falling piece should only join the stack once the rules say it's part of the grid.
