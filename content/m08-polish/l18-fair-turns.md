---
title: 'Fair turns, and a half turn'
minutes: 9
---

Your kick table has a quiet bias in it. It's been there since step 7, and you put it there the moment you wrote one sideways kick before the other. This lesson finds it, fixes it with one line of data handling, and adds a third way to turn.

## The bias

Somewhere in your table, "one left" comes before "one right", or the other way round. Say left is first. Now picture a turn that doesn't fit in place, with room on **both** sides:

```viz-grid
{
  title: 'A T with a block right under its middle, turned each way. Left is tried first.',
  size: 24,
  boards: [
    { title: 'Before', rows: ['#.......#', '#...T...#', '#..TTT..#', '#...#...#', '#########'], note: 'in the middle' },
    { title: 'Clockwise', rows: ['#.......#', '#..T....#', '#..TT...#', '#..T#...#', '#########'], note: 'kicked left' },
    { title: 'Counter-clockwise', rows: ['#.......#', '#..T....#', '#.TT....#', '#..T#...#', '#########'], note: 'kicked left again' },
  ],
}
```

The situation is perfectly symmetrical: a T in the middle, a block under its centre. A clockwise turn and a counter-clockwise turn are mirror images of each other. So their results should be mirror images too. They aren't. Both got pushed **left**, because the table always asks about left first.

A player won't put it in those words. They'll just feel that turning one way is "smoother" than the other, and they'll be right.

## What fair means here

> A mirror-image situation should give a mirror-image result.

If the clockwise turn was kicked one column **left**, then the same turn done counter-clockwise should be kicked one column **right**.

There's a neat way to get that. Don't write a second table. **Derive** it from the first, the way you derive the level from the lines: for a counter-clockwise turn, use the same table with every sideways kick flipped.

| Your table, for clockwise | Mirrored, for counter-clockwise |
| --- | --- |
| `[0, 0]` | `[0, 0]` |
| `[0, -1]` | `[0, 1]` |
| `[0, 1]` | `[0, -1]` |
| `[-1, 0]` | `[-1, 0]` |
| `[0, -2]` | `[0, 2]` |

Rows don't change: up is up whichever way you turn. Only the column part changes sign.

```viz-grid
{
  title: 'The same two turns, with a mirrored table for counter-clockwise',
  size: 24,
  boards: [
    { title: 'Clockwise', rows: ['#.......#', '#..T....#', '#..TT...#', '#..T#...#', '#########'], note: 'kicked left' },
    { title: 'Counter-clockwise', rows: ['#.......#', '#....T..#', '#...TT..#', '#...#T..#', '#########'], note: 'kicked right: its mirror image' },
  ],
}
```

## Changing every item of a list: `map`

"The same list, with something done to every item" is what the array method `map` is for. It calls your function on each item and collects the answers in a **new** array:

```js
[1, 2, 3].map((n) => n * 10); // [10, 20, 30]
```

The original is untouched, which is exactly what you want here: `KICKS` must stay as it is for clockwise turns.

Each item of your table is itself a pair, and you can take a pair apart right in the function's parameter, the same way your loops take `[dRow, dCol]` apart:

```js
kicks.map(([dRow, dCol]) => /* a new pair */);
```

```quiz
Q: `mirrorKicks` is given `[[0, 0], [0, -1], [-1, 0], [0, 2]]`. What does it return?
- [ ] `[[0, 0], [0, -1], [1, 0], [0, 2]]`
- [x] `[[0, 0], [0, 1], [-1, 0], [0, -2]]`
- [ ] `[[0, 2], [-1, 0], [0, -1], [0, 0]]`
> Only the column part of each pair changes sign. The row part and the **order** of the entries stay exactly as they were: the order is your design, and mirroring keeps it.
```

## A half turn

Some games offer a third turn: straight to the opposite side, in one press. It saves a key press, and now and then it reaches somewhere two quarter turns can't, because the piece never has to fit in the position in between.

You don't need a new rotate function. A half turn is two quarter turns of the **matrix**:

```js
rotateRight(rotateRight(shape));
```

Notice what that isn't. It isn't two calls to `tryRotate`, which would need the half-way position to be free, and could be kicked twice. The matrix is turned twice, and then the result is tried **once**, with one search through the kicks.

Which table does a half turn use? It has no handedness: it's the same whichever way you think of it going. So it uses your table as it stands.

| `direction` | The matrix | The kicks |
| --- | --- | --- |
| `1` | `rotateRight(shape)` | `KICKS` |
| `-1` | `rotateLeft(shape)` | `mirrorKicks(KICKS)` |
| `2` | `rotateRight(rotateRight(shape))` | `KICKS` |

```quiz
Q: A piece is turned a half turn by calling `tryRotate(game, 1)` twice. Another is turned with one `tryRotate(game, 2)`. When can the results differ?
- [ ] Never: two quarters always equal a half
- [x] When the quarter-turned position doesn't fit, or only fits with a kick
- [ ] Only for the long piece
> The matrices end up the same. But two separate turns each have to find a place to fit, so the first one may be refused or kicked sideways. One half turn skips the middle position altogether.
```

## Nothing else has to change

`findKick` already takes its table as a parameter. That decision, back in step 7, is why this whole lesson costs one small function and three lines in `tryRotate`. The search doesn't know or care that the table it was handed is a mirror image.

And the rest comes along for free: a half turn restarts the lock wait, counts as "the last action was a turn" for a spin, and is blocked while paused, because it goes through the same door as the other two.

```quiz
Q: Why derive the counter-clockwise table with `mirrorKicks(KICKS)` and not write a second table by hand?
- [ ] Because a second table would be slower
- [x] Because the two could then drift apart: change one, forget the other, and the bias is back
- [ ] Because JavaScript can only export one table per file
> One table is one source of truth. The mirrored one is worked out from it every time, so retuning your kicks keeps both directions fair without your having to remember to.
```

Next you'll write `mirrorKicks`, teach `tryRotate` its three directions, and put the half turn on a key.
