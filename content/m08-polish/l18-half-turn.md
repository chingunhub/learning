---
title: 'A half turn'
minutes: 7
---

Your game turns pieces a quarter at a time, each way. Some games add a third key: straight to the opposite facing, in one press. It saves a key press on every piece that needs turning right round, and now and then it reaches a place two quarter turns can't.

It's a small feature, and it's a good test of the turning code you built in step 8: if that was put together well, a third kind of turn should slot in beside the other two.

## Two quarters of the matrix

You don't need a new rotate function. A half turn is two quarter turns of the **matrix**:

```js
rotateRight(rotateRight(shape));
```

```viz-grid
{
  title: 'A half turn takes facing 0 to 2, and 1 to 3',
  size: 22,
  boards: [
    { title: '0', rows: ['.T.', 'TTT', '...'], box: [0, 0, 3] },
    { title: '2', rows: ['...', 'TTT', '.T.'], box: [0, 0, 3], note: 'a half turn on' },
    { title: '1', rows: ['.T.', '.TT', '.T.'], box: [0, 0, 3] },
    { title: '3', rows: ['.T.', 'TT.', '.T.'], box: [0, 0, 3], note: 'a half turn on' },
  ],
}
```

And the facing moves **two** steps round the circle. The line you already have for the new facing copes with that as it stands, if `direction` is allowed to be `2`:

```js trace
const rotation = 3;
for (const direction of [2, 1, -1]) {
  const to = (rotation + direction + 4) % 4;
  console.log(direction, to);
}
```

```quiz
Q: A piece faces 3 and is given a half turn. Which way does it face?
- [ ] 5
- [ ] 2
- [x] 1
> `(3 + 2 + 4) % 4` is `9 % 4`, which is 1. Facing 3 points left, and its opposite, pointing right, is facing 1.
```

## One search, not two

Notice what a half turn **isn't**. It isn't two calls to `tryRotate`.

Two separate quarter turns each have to find somewhere to fit. If the position in between is blocked, the first one is refused and nothing happens. And if the first one is kicked, the piece has moved before the second one starts, so it ends up somewhere a single half turn wouldn't have put it.

A real half turn skips the middle altogether. The matrix is turned twice, and then that result is tried **once**, with one search through one list of kicks.

```viz-grid
{
  title: 'A long piece in a tunnel two rows high',
  size: 24,
  boards: [
    { title: 'Before', rows: ['########', '.IIII...', '........', '########'], note: 'lying in the upper row' },
    { title: 'A quarter turn', rows: ['###I####', '...I....', '...I....', '###I####'], mark: [[0, 3], [3, 3]], note: 'no room to stand: refused' },
    { title: 'A half turn', rows: ['########', '........', '.IIII...', '########'], note: 'it flips to the lower row' },
  ],
}
```

```quiz
Q: A piece is turned half-way round by pressing the clockwise key twice. Another is turned with one press of the half-turn key. When can the two end up different?
- [ ] Never: two quarters always equal a half
- [x] When the quarter-turned position doesn't fit, or only fits with a kick
- [ ] Only for the long piece
> The matrices end up the same. But two separate turns each have to find a place, so the first may be refused or kicked sideways. One half turn never visits the middle position.
```

Now make a little more room and look for an even stranger result. A taller gap can let both turns succeed and put the piece in different places. In this tunnel the floor moves down, so the I always starts one row below the same roof.

```viz tunnel
{}
```

## Which kicks?

The tables you built in step 8 have a list for each **quarter** turn: `'0>1'`, `'1>2'` and so on. There's no `'0>2'` in them, and the standard system doesn't define one. A half turn is an extra, so its kicks are yours to design, the way your first list was in step 7.

It doesn't need much. A half turn has no left or right to it: it's the same turn whichever way you imagine it going. So there's no mirror image to worry about, and one short list will do for every piece:

| The situation | The kick that helps |
| --- | --- |
| Room to turn | In place, first |
| Lying on the floor: the turned piece would poke through it | One row up |
| Standing against the left wall | One column right |
| Standing against the right wall | One column left |

That's four entries. Because the list is short and has nothing that reaches down, a half turn won't perform the twists from step 8. It's a convenience, not a trick.

## Where it goes

`tryRotate` already has everything else. For a half turn only two things differ, and both are choices it makes near the top:

| Part | A quarter turn | A half turn |
| --- | --- | --- |
| The matrix | Turned once | Turned twice |
| The list of kicks | `kicksFor(piece, to)` | Your half-turn list |

Everything after that is shared: build the candidate with its new facing, hand it to `findKick`, keep it or throw it away. And everything that hangs off a turn comes along for free: a half turn restarts the lock wait, counts as "the last action was a turn" for a spin, is buffered between pieces, and is blocked while paused, because it goes through the same door as the other two.

```quiz
Q: After adding the half turn, which of these needs new code?
- [ ] The lock delay, so that a half turn restarts the wait
- [ ] Spin detection, so that a half turn counts as a turn
- [x] Neither: both happen in the part of `tryRotate` that every turn shares
> What happens after a turn has worked is one piece of code, and all three kinds of turn reach it. That's the pay-off for sending every turn through one function.
```

Next you'll write the short list, teach `tryRotate` its third direction, and put the half turn on a key.
