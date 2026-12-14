---
title: "Give a bot the same bag twice"
minutes: 9
---

You change a weight, play once, and the CPU clears more lines. Did your change help, or did the next bag happen to be kinder? To answer that question you need a repeatable game and a runner that knows exactly when to stop it.

## Keep the bag outside the strategy

`seededGame(42)` starts a fresh random number generator at the same point every time. It deals a shuffled seven-piece bag and refills as play consumes letters. Two games can draw different numbers of letters after a hold, yet both are consuming the same underlying sequence. A completely different strategy can be tested on the same seed.

Create one game at the start of a trial. Before each decision, call `readTurn` with that game. Your planner receives a scratch board and two visible letters. If it copies a live random function into a simulation and draws from it, the following real turn will quietly change. With this interface the planner never receives that function.

### A private counter inside a function

A seed is useful because we can start the same sequence twice. First try that idea with three letters written out in advance. The outside function returns a smaller function. That smaller function keeps access to `index` even when the outside call has finished. This is a **closure**.

```js trace
function dealer(letters) {
  let index = 0;
  return () => letters[index++];
}
const left = dealer('TJO');
const right = dealer('TJO');
console.log(left(), left(), right());
```

Each call to `dealer` creates its own counter. The expression `index++` gives the old index to the lookup and then advances it. Predict the last letter printed. Replace `dealer('TJO')` on the right with just `left`. The same script now runs two players through one counter. Can you spot the first turn where the error becomes visible?

### Count draws separately from locks

Here are the first three bags dealt by the course engine on three seeds. The first letter has already been drawn. Advance one player as though that player held into an empty pocket. Which cursor should move?

The bug switch models a single shared draw count. Advance just the left side while watching the two letters on the right. This readout is a dealer’s debugging view. Your planner never gets to read the hidden part.

```viz streams
{}
```

## Record the ending along with the score

Imagine a report that says “seven lines.” It could describe twelve healthy placements, a top-out on the final lock, or a program that gave up halfway. Preserve the reason.

| Ending | What happened to the last turn |
| --- | --- |
| `limit` | The allotted locks were completed |
| `top-out` | A piece could no longer spawn |
| `no-plan` | The strategy declined to play |
| `invalid` | The proposed controls could not be replayed |

`playInputs` applies each real input and settles the engine's clear and entry delays. By the time it returns, `game.lines` includes the clear. A valid last drop can spawn a blocked piece. Count that lock and report the top-out, even when it was also the last turn in your budget.

```quiz
Q: A trial has a budget of 10. Its tenth drop succeeds and the next spawn is blocked. What report describes it?
- [ ] Nine placed, top-out
- [ ] Ten placed, limit
- [x] Ten placed, top-out
> The tenth piece did lock. The real post-lock ending carries information that would disappear if the budget check ran first.
```

Try the center-drop policy in the drill. Before extending the trial, predict whether the next piece will fit. Replay the same seed from one lock and see if it dies on the same turn.
