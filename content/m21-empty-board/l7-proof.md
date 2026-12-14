---
title: "Find a finish and bring it back"
minutes: 16
---

A teammate says, “I can clear that in two pieces.” You ask how. They show you the last placement.

That's half the answer. You want a route from **here**, including the move that makes the finish possible.

## Turn one question into a smaller one

We already have `offers`. Each offer contains the inputs to reach a result and, when the queue tells us enough, an `after` view. Suppose we have three turns left. After choosing a move with no perfect clear, what's the next question?

**Can you solve the new position in at most two turns?**

It's the same problem with a smaller number. When the code calls its own function with that smaller input, that's **recursion**.

```js trace
// If each room has a route to the exit, we can build the walk on the way back.
function walk(room, left) {
  if (room.exit) return [room.name];
  if (left === 0) return null;
  for (const door of room.doors) {
    const path = walk(door, left - 1);
    if (path) return [room.name, ...path];
  }
  return null;
}

const goal = { name: 'exit', exit: true };
const deadEnd = { name: 'cellar', doors: [] };
const hall = { name: 'hall', doors: [goal] };
const start = { name: 'start', doors: [deadEnd, hall] };
console.log(walk(start, 2));
```

In **Step through**, open **Calls**. Choose `walk #2` and check the room name. Press **End** in the call diagram to see what this visit gives back. Now choose `walk #3`. The two strips share a row because one visit ends before the other begins. The longer strip above them is still waiting for a route.

Follow the first `null` back to the room that receives it. Which door does that room try next? Now give the walk a budget of one step and see whether it can still reach the exit.

The call that reached the exit knows only its own room. Each waiting call adds a room to the front. The earliest call returns the entire path.

## Watch a call return

Here are two rows and just enough O pieces to finish them. A number stands for the **left column** of a drop. With four spaces left, dropping at 7 covers columns 7 and 8. The last O needs two neighbours. Where can it go now?

Set **Allowance** to 2. Choose **7** first and press **Finish**. Then choose **6** first and finish again. You changed the order, without changing which moves were legal. Can you explain the two answers?

The little bars beside each call show which columns are occupied on both rows. The numbers in brackets below a call show the moves that brought you **to** that call. Watch for a different list on the right as answers come **back**.

```viz proof
{}
```

Try **Split** with the full allowance. Each side has three spaces. An O always fills two on the same side. What will be left after you've used one O on each side?

We're only asking for drops that fit inside the gaps. Dropping on top would leave cells above these two rows. There aren't enough pieces to complete a third row.

## Three possible answers

1. **Solved.** Here's a list of legal placements ending with an empty board.
2. **None.** We checked every relevant branch inside the visible turns and the chosen movement rules.
3. **Limit.** There's a question we haven't had time to ask.

That last answer is important. You can't cache a definite failure if you just ran out of time. A larger allowance might find a route.

```quiz
Q: Two calls have each generated 30 offers. The budget counts expansions. How much did you spend?
- [x] Two, one per position expanded
- [ ] Sixty, one for each offer
- [ ] One, because recursion is a single call
> The expensive operation we're counting is asking for a whole list of offers from a position.
```

## One budget for the whole tree

Put `used` in the outer function. An inner `visit` can read and change it. Every recursive call then sees the same counter. The remaining *depth* is different. It's a value passed down each path. Searching a dead end should cost work, but it shouldn't shorten another path.

We'll use depth-first search. It follows one promising lead all the way down before trying the next. We check every immediate clear before going deeper, but there's no general promise that the first proof has the fewest turns.
