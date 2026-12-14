---
title: "What makes one landing better?"
minutes: 10
---

Give a bot nine places to put a square and it still needs a reason to choose one of them. Make a guess about what will keep the well playable, express the guess as a number, and let it pick the highest number. This is a **heuristic**. You can test one in a game long before you can prove anything about it.

## Put prices on consequences

The starting policy earns 8 units per cleared row. It pays 0.5 per unit of total height, 6 per hole, and 0.35 per unit of bumpiness. These units belong to the CPU. The game's score display uses different rules.

| Candidate | Rows | Height | Holes | Bumpiness | Value |
| --- | ---: | ---: | ---: | ---: | ---: |
| A | 1 | 45 | 3 | 7 | −34.95 |
| B | 0 | 52 | 0 | 15 | −31.25 |

These are two placements of the same L, on **turn 18 of seed 1**. A takes a line, but roofs over three cells. Check it against the price list.

```js trace
const a = 8 - 0.5 * 45 - 6 * 3 - 0.35 * 7;  // -34.95
const b = 0 - 0.5 * 52 - 6 * 0 - 0.35 * 15; // -31.25
console.log(a > b ? 'A' : 'B');
```

Raise the price of a hole from 6 to 9 in **both** expressions. Which choice pays for the change? Try a price of 2 as well. A fixed position like this makes it possible to find the exact price where the bot changes its mind.

B wins this comparison. What would happen if you doubled only the reward for a row? Try it, then change the hole penalty until the order flips back.

```viz trade
{}
```

The drill's **L puzzle** replays the 17 moves that led here. Take over from this exact position. See how the next piece fits when you leave the well open.

```quiz
Q: Both candidates have negative values. Which one does this CPU want?
- [x] The larger number, −31.25
- [ ] The one that cleared a row, regardless of value
- [ ] Neither, because moves need positive scores
> A value is an ordering. The bot still has to play when every choice has a cost.
```

### A good move can have a negative score

If you keep a running best score starting at zero, any position with three bad choices could leave the bot with no move. Sorting a list of legal candidates is one way around that. JavaScript asks a comparison function which of two entries comes first.

```js trace
const moves = [
  { name: 'left', value: -3 },
  { name: 'flat', value: -11 },
  { name: 'right', value: -3 },
];
const ordered = moves.slice();
ordered.sort((a, b) => b.value - a.value);
console.log(ordered.map(m => m.name));
```

A negative comparison puts `a` before `b`. A zero leaves equal choices in their original order. This tie rule will matter when you replay a decision. Change the sign and watch which move comes first. The calls to the comparison function are up to the engine, so test the final order rather than counting comparisons.

## Make the first bot playable

The supplied `straightDrops` turns at the starting row, walks left or right, and hard-drops. Each candidate carries a landing pose and a list of inputs the game accepts. The square in an empty ten-column well has nine distinct positions. Trying four facings of that square simply repeats the same positions.

Your job is to evaluate those candidates. Keep the resulting grid with its value. In the preview you can browse alternatives, spot the hole a worse move would leave, and then ask the bot to play its favorite. On a tie, keep the earlier candidate. Repeating seed 42 should reproduce the same decisions.

Try following five turns. Pick one decision you would have played differently. Was the landing you wanted present but underrated, or missing from the list entirely? The next module can fix the second problem.

## Before you let it play

```checkpoint
Q: You remove the bottom block of a two-block solid column and leave the top block in place. Which measurements change?
L: m10/l1-read-the-stack
- [ ] Height and bumpiness both fall by one
- [x] Holes increase by one while height and bumpiness stay the same
- [ ] Only the column height changes
> The roof did not move. The new empty cell lies below it.
---
Q: Evaluating candidate B first changes the value reported for candidate A. Where would you look?
L: m10/l2-try-a-landing
- [x] A shared row that a scratch landing wrote into
- [ ] The number of visible letters after a hold
- [ ] The direction of a numeric sort
> A's board should depend only on its input. A preceding candidate must not be able to change that input.
---
Q: Two feature reports have the same height and bumpiness. A reports one extra hole and one extra cleared line. With the starting weights, how does its value compare?
L: m10/l3-choose-a-move
- [ ] Six points worse
- [x] Two points better
- [ ] Fourteen points better
> One line earns eight and one hole costs six. The shared height and roughness terms cancel.
```
