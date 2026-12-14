---
title: "Prove a puzzle or admit you ran out of time"
minutes: 13
---

Your solver just examined a hundred boards. It found no win. Is it safe to tell the puzzle author to start over?

Let's make the same mistake with only two boards.

## One search inside another

Pick Split pair. There are two square pieces and a four-cell gap, two rows deep. The first O fits on the right. The second needs to move two columns left.

Use a budget of one below. Then try two. At which point do you actually know the puzzle can be solved? Add one extra cell and ask again.

```viz replay-prove-the-puzzle
{}
```

The search you wrote last time explores a **single piece**. Here we'll use its entire result as one step. Each candidate offers a path, the grid after clearing and a landing note. To try the next piece, call the same function again with that new grid and the next queue index.

This is a **depth-first search**. Follow one choice all the way to the last piece. If it fails, return to the parent and try another choice. Keeping each parent's board intact makes that return cheap.

## Follow the return value home

Here's a tiny tree. There are three routes into the leaves. Only one reaches gold. Before running the trace, predict the order of the visits and the string that comes back.

```js trace
const tree = { start: ['A', 'B'], A: ['C'], B: ['D', 'E'] };
function visit(name) {
  console.log(name);
  if (name === 'D') return name;
  for (const child of tree[name] ?? []) {
    const rest = visit(child);
    if (rest !== null) return name + rest;
  }
  return null;
}
console.log(visit('start'));
```

C fails. A has no other children and fails too. At the root that failure means **try B**. Only after every child has failed can the root report failure.

In the drill the final piece is the base case. Ask `hit` about its landing. A successful suffix joins the current input string on the way back up. This finds a legal solution. A different ordering could find a shorter one.

```quiz
Q: Your last budget unit found a winning final lock. Which result should you return?
- [ ] Limit, because the counter reached zero
- [ ] Impossible, because some choices remain
- [x] Solved, with the path
> One verified path is enough for a win. You need remaining budget only when you still have to visit another board.
```

## Share a budget

Keep one counter outside the recursive function. Charge one unit whenever you're about to ask for all the legal landings on a board. The root counts too. If no units remain when another call is needed, return `'limit'` and pass it back unchanged. Test for that marker before treating a string as winning inputs.

| Result | Evidence |
| --- | --- |
| Solved | A complete path reached the goal. |
| Impossible | Every allowed path failed. |
| Limit | At least one branch still needs work. |

Now run Split pair at budgets 1 and 2 in the workshop. Play the proof. Add a block and try a larger budget. Two Os add eight squares. How many occupied squares can disappear in each full row? Sometimes a little arithmetic can tell you the answer before the tree does.
