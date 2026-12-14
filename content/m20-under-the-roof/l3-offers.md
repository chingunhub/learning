---
title: "What will I have left?"
minutes: 11
---

You have an O in your hands. There's a beautiful T slot at the bottom. A T is in your pocket.

One bot looks at the O and picks a sensible flat place. The other uses hold, takes the T and scores a triple. Both can find the slot. Only one of them thought to **change the piece**.

## Follow the letters

Start with the piece in play and the next three letters on paper. Before you run the experiment, write the next piece and the contents of hold after each possible decision.

```viz offers
{}
```

`turnOptions(view)` already makes a copy of each legal start. Open `cpu/options.js`. Look at the `next` array in the branch that swaps with an empty pocket. One piece came out of that array before the first movement.

When you place the chosen piece, the **first letter left in the branch** is the one that comes into play. The rest are the next turn's preview. If no letters are left, we have reached the edge of what we can see. Mark that edge with `null`. Making up a letter here would quietly give your bot extra information.

## Add a consequence to each choice

A single record can answer three kinds of questions.

| Question | Evidence |
| --- | --- |
| Can I actually do this? | Inputs from the branch and the arrival |
| How much did I earn? | Rows, spin, difficulty and perfect clear |
| What happens next? | Remaining grid, pocket, measurements and a new view |

Call one such record an **offer**. This is a useful boundary. An opponent interested in spins and an opponent interested in surviving can look at exactly the same list.

```js trace
const branch = { moves: ['hold'] };
const arrival = { moves: ['left', 'cw', 'drop'] };
const commands = [...branch.moves, ...arrival.moves];
console.log(commands, branch.moves);
```

Try two separate `push` calls on the original branch instead. Imagine making three offers from it. Which earlier commands would the third offer inherit?

A spread copies the items into the new array. If `branch.moves` is empty, only the movement inputs appear.

```quiz
Q: You are holding J. You swap O for J, play the J and lock it. The queue began S, I, T. What is the next view?
- [x] S in play, O in hold, I and T next
- [ ] I in play, O in hold, T next
- [ ] S in play, an empty pocket, I and T next
> The J came from hold. Only the spawn after placement spent a queue letter.
```

## Leave one decision open

An exhaustive search is useful for a tight slot. A cheap straight drop can be enough for a fast estimate. Can we support both without writing the whole function twice?

In JavaScript a function is a value. Make the search an argument. Give it a default. You'll see this trick again when we need to count searches in a test.
