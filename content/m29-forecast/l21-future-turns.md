---
title: "Account for the piece in your pocket"
minutes: 14
---

A bot forecasts an empty board, starts the plan and gets the wrong piece on turn three. The problem was two words in our plan. **Hold first.**

When the pocket was empty, a hold used the next piece immediately. When it was full, the next piece stayed in the queue. A forecast needs to model both cases.

## One queue, many cursors

Keep one array of upcoming letters. A projected board stores the index of the next letter to play. The active piece at the start of the real turn is outside this array.

```viz futureTurns
{}
```

It's tempting to write `next.shift()`. But the moment one branch shifts the shared array, its siblings are playing a different game. Pass an index instead. A branch that doesn't spend the next piece simply leaves the index alone.

### Read the siblings side by side

Picture a future turn where the L is the next piece to play. In the first branch we use it. In the second we put it into an empty hold and use the T. Which letter will be next for each branch?

```js trace
const next = ['L', 'T', 'J'];
const at = { index: 0, hold: null };
const keep = { ...at, index: 1 };
const swap = { index: 2, hold: next[0] };
console.log(next[keep.index], next[swap.index], next[at.index]);
```

Both branches can reference the same array because neither writes to it. Change the hold from empty to occupied. Which branch would need an adjustment to its cursor?

## The first turn has different information

The real movement search already gave us a legal offer. Check whether its commands begin with `hold`. If they do and the pocket was empty, the first letter of `view.next` has already been spent. Our new state starts at index 1. Otherwise start at 0.

After that the current piece comes from the array itself. Every forecast spends at least one letter. An empty hold spends two.

```quiz
Q: The forecast points to J, followed by O and I. The pocket contains Z. After holding and placing the Z, what comes next?
- [ ] I, because hold spent two positions
- [x] O, with J in the pocket
- [ ] J, because the pocket was full
> Picking up J advanced the cursor by one. Exchanging it with Z didn't use an extra letter.
```

## An honest edge to the forecast

We stop if we don't know what spawns. Even if there's a useful piece in hold, we won't invent the next active piece. The real game will reveal more letters on the next turn.

The viewer lets you walk this tree yourself. Watch both the hold letter and the preview as you step forward and undo. An undo is just restoring one little record.
