---
title: "What is in the pocket?"
minutes: 8
---

The CPU sees an S piece on a board with a square gap. There is an O in the preview. If the pocket is empty, pressing hold puts the S away and brings that O into play. But that button also changes what “next piece” means for the rest of the decision.

## Write down both possible futures

Suppose the active piece is S, the two visible letters are O then I, and hold is available. Work through the three rows before trying the quiz.

| Pocket on arrival | First action | Piece to place | Pocket afterward | Still visible |
| --- | --- | --- | --- | --- |
| Empty | Keep | S in its current pose | Empty | O, I |
| Empty | Hold | A fresh O | S | I |
| J | Hold | A fresh J | S | O, I |

The **keep** branch can begin halfway down the well. Creating a new S at the top would invent moves the player can no longer make. The **hold** branch really does spawn a fresh incoming piece. A stack can leave the current piece clear but block that new spawn. The planner can discard a losing swap before it ever touches the live game.

```quiz
Q: The pocket contains J and the preview reads O, I. You hold, then place J. What piece did you see coming immediately after J?
- [ ] I, because every hold consumes O
- [x] O, because the pocket supplied J
- [ ] S, because it went into the pocket
> The occupied pocket and current piece traded places. There was no reason to draw from the queue.
```

### Leave the unknowns unknown

Shrink the preview to one letter with the pocket empty. After a hold, the current turn is still playable. The reply has become a question mark. Compare that with a J already in the pocket.

```viz branch
{}
```

### A letter belongs to one future

The call `shift()` returns the first element **and mutates the array**. Here we try drawing from the queue while considering a swap. Pause after the draw. Which two names still point to the same pair of letters?

```js trace
const next = ['J', 'T'];
const keep = { next };
const swap = { next: next.slice() };
const drawn = swap.next.shift();
console.log(drawn, keep.next, swap.next);
```

Replace `next.slice()` with `next`. The keep branch loses its J without ever using hold. This kind of bug makes search depend on the order in which you ask questions. Reverse two branches that should be independent and see whether they still produce the same options.

## Give a planner only what a player can see

The game's internal queue often holds most of a bag. The two-well display shows two upcoming letters. `readTurn(game)` copies those two, the current pose, the pocket, and the well. Search works on that snapshot. Reading more of the bag would quietly give the CPU information its opponent lacks.

The first action of a hold branch will later be prefixed to its movement route. For now, predicting the pocket and the remaining preview is enough. Try **Toggle availability** in the drill. The keep option survives after hold has been used, even on the same board.
