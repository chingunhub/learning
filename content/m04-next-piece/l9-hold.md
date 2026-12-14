---
title: 'Hold'
minutes: 9
---

The queue lets the player **see** the future. Hold lets them **change** it, a little: one piece can be put aside and brought back when it's wanted.

It's a small feature, and most of this lesson is about its two rules. Both exist to stop the player abusing it.

## What hold does

There's one pocket, and it fits one piece. Pressing the hold key swaps the piece in play with whatever is in the pocket.

```viz-grid
{
  title: 'Hold, the piece in play, and the front of the queue',
  size: 26,
  boards: [
    { title: 'Hold', rows: ['....', '....', '....'], note: 'empty' },
    { title: 'In play', rows: ['.SS.', 'SS..', '....'] },
    { title: 'Next', rows: ['IIII', '....', '....'] },
  ],
}
```

There are two cases, and they differ only in where the new piece comes from:

| The pocket is… | The piece in play goes… | The new piece in play is… |
| --- | --- | --- |
| Empty | Into the pocket | The next one from the queue |
| Holding a piece | Into the pocket | The piece that was in the pocket |

```viz-grid
{
  title: 'Two holds in a row, with a landing in between',
  size: 26,
  rows: ['......SS...IIII', '.....SS........', '...............'],
  steps: [
    { caption: 'Left to right: **hold**, **in play**, **next**. The pocket is empty, an S is in play, and the long piece is next.', rows: ['......SS...IIII', '.....SS........', '...............'] },
    { caption: 'The player holds. The pocket was **empty**, so the S goes in and the long piece comes out of the queue.', rows: ['.SS..IIII...T..', 'SS.........TTT.', '...............'] },
    { caption: 'The long piece lands, and the T comes into play as usual. The S waits in the pocket.', rows: ['.SS...T....OO..', 'SS...TTT...OO..', '...............'] },
    { caption: 'The player holds again. The pocket has an S, so they **swap**: the T goes in, the S comes out. The queue doesn\'t move.', rows: ['.T....SS...OO..', 'TTT..SS....OO..', '...............'] },
  ],
}
```

## Remember the least you can

What should the pocket actually store? The piece in play is an object with a `shape` that may be turned, and a `row` and `col` somewhere down the well. None of that should survive a hold. A piece that comes back from the pocket starts again: at the top, in the middle, facing the way it always starts.

So don't store the piece. Store its **letter**:

```js
game.hold = game.piece.type; // 'S'
```

You already have a function that turns a letter into a fresh piece at the top: `createPiece`. Storing the letter means the fresh start isn't something you have to remember to do. It's the only thing that **can** happen.

```compare
--- ✘ Store the piece
game.hold = game.piece;
// Later: still turned, still at
// row 14. You'd have to reset the
// shape, the row and the col, and
// not forget one.
--- ✔ Store the letter
game.hold = game.piece.type;
// Later: createPiece(game.hold)
// builds a new one from scratch.
// There is nothing to reset.
```

An empty pocket needs a value too. Use `null`, the same "nothing here" you used for empty cells of the grid.

```quiz
Q: The player turns a T so it points down, moves it to row 12, and holds it. Three pieces later they swap it back in. Where and how does it appear?
- [ ] At row 12, pointing down, as they left it
- [ ] At the top, pointing down
- [x] At the top, pointing up, like any new T
> Only the letter `'T'` was kept. `createPiece('T')` makes a brand new piece, with the matrix from `SHAPES` and the starting position.
```

A tiny experiment shows what the hold box would inherit if you gave it the whole object. Predict the final row of `kept`.

```js trace
const piece = { type: 'S', row: 8 };
const kept = piece;
const letter = piece.type;
piece.row += 3;
console.log(kept.row, letter);
```

Two names still refer to the moving piece. A letter gives you permission to construct a fresh one when the player asks for it.

## Rule one: once per piece

Without a limit, hold breaks the game. A piece about to land in a bad spot? Hold. The piece that comes out is about to land badly too? Hold again, and the first one is back at the top. The player could swap for ever and never lock anything.

So: **one hold per piece**. After a hold, the key does nothing until a piece has landed.

That needs one more thing for the game to remember, a yes-or-no:

| Moment | `game.canHold` becomes |
| --- | --- |
| A new game | `true` |
| The player holds | `false` |
| A piece lands | `true` |

A value like this, that only says whether something is allowed right now, is often called a **flag**. `game.over` is one too.

```quiz
Q: The player holds, and the piece that comes into play lands. A new piece arrives. Can the player hold now?
- [x] Yes. Landing switched the flag back on
- [ ] No. Hold can only be used once per game
- [ ] Only if the pocket is empty
> The limit is once per **piece**, not once per game. Landing is what resets it, so each piece that comes down gets one chance to be swapped.
```

## Rule two: a new piece is a new piece

When a piece comes into play from a hold, it's arriving at the top of the well exactly like a piece dealt after a landing. So the same question applies: does it fit where it starts?

If the stack has reached the top and the swapped-in piece has no room, the game is over, just as it would be after a landing. You wrote that check in step 5:

```js
if (collides(game.grid, game.piece)) game.over = true;
```

There are now three places where a piece comes into play: a new game, a landing, and a hold. When the same few lines are wanted in a third place, that's usually the moment to give them a name and a function of their own. You'll get the chance in the drill; it's your call.

Play a tiny planning game. Try to land I and then S, leaving T in the pocket. Watch which requests actually spend a letter from the queue.

```viz pocket
{}
```

## Hold is a request, like every key

By now the pattern should feel familiar. The key handler doesn't swap anything. It asks:

```js
holdPiece(game); // true if the hold happened, false if it wasn't allowed
```

And the function decides, in a fixed order: is it allowed? Then swap. Then switch the flag off.

```quiz
Q: `holdPiece` is called while `game.canHold` is `false`. What should have changed in the game when it returns?
- [ ] The pocket and the piece are swapped, but the flag stays `false`
- [x] Nothing at all, and it returns `false`
- [ ] The flag flips back to `true`
> A refused request changes nothing, the same as a refused move or a refused turn. The first thing the function does is check whether it's allowed.
```

Next you'll add the pocket, the flag and `holdPiece`, and put hold on the keyboard. The preview gets a hold box above the queue.

```checkpoint
Q: A player sees two I pieces together. How many consecutive I pieces could two ordinary seven-piece bags produce at most?
L: m04/l8-bag-and-queue
- [x] Two, across the join
- [ ] One, because the bags contain distinct pieces
- [ ] Three, if the first bag ends with I
> Each bag supplies exactly one I. Only the end of one and start of the next can touch.
---
Q: The pocket is empty, S is active, and T then O lead the queue. After holding once, which letter is next in the queue?
L: m04/l9-hold
- [x] O
- [ ] T
- [ ] S
> The pocket keeps S. T becomes active, leaving O as the next preview.
---
Q: Two runs share a seed. One swaps an active piece with a full pocket. The other simply leaves its active piece alone. Before either locks, what should still match?
L: m04/l9-hold
- [x] The next queue
- [ ] The falling type, for every possible swap
- [ ] The right to hold again immediately
> A swap with a full pocket consumes no queue entry. The changed pose and hold permission are separate state.
```
