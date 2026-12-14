---
title: "What is buried under this board?"
minutes: 12
---

A triple looks like a good way to get out of trouble. Did it actually remove any of the rows your opponent sent?

In a battle, garbage is usually a row almost full of neutral blocks. Give those cells a special value, `GARBAGE`, that none of the pieces uses. Now you can ask which rows of your starting board still contain garbage.

## Follow the topmost hole

We'll start with a simple model. Each incoming row has a single gap. Your pieces might already be blocking the path down to it. Trace a vertical line from the gap up to the sky. How many blocks would have to move before you could drop a straight piece into it?

```viz dig
{}
```

Call that number `cover`. A buried gap matters more if you're trying to survive the next few pieces than a pretty horizon high above it. When the top dirty row disappears, measure **again**. The new gap could be in a different column.

## Value the difference

```js trace
const before = { depth: 5, cover: 1 };
const after = { depth: 4, cover: 3 };
const removed = before.depth - after.depth;
const uncovered = before.cover - after.cover;
console.log(removed, uncovered);
```

A move can remove one grey row while burying the next hole more deeply. Try giving a point to each line removed and half a point to each block uncovered. Would you take that trade with the roof two rows away?

A move that clears two ordinary rows scores points. A move that clears two incoming rows scores points **and** reduces the depth of the problem. Carry both numbers.

There's another signal we can use. A battle preview can tell us how many rows might rise soon. If the current stack is thirteen rows high and four more are coming, we should care about the height we'll have **after** the rise.

```quiz
Q: A clear removes the top garbage row. The next gap is covered by two blocks. Should we count from the old gap column?
- [ ] Yes. Its column never changes.
- [x] No. Find the first remaining garbage row on the new grid.
- [ ] The next gap is always exposed.
> Measure each resulting grid independently. Row numbers and gap columns can both change.
```

## Keep the guess separate from the rule

A clear might cancel garbage. A large attack might cancel everything. For now we give a little extra weight to clearing lines while there's pressure. That's a prediction of usefulness. It doesn't actually remove anything from an opponent's attack.

In **Game modes and battles** you'll implement the queue and know the exact number of cancelled lines. You can feed that stronger signal back to Counter.

```checkpoint
Q: A wall reaches row 6, but its bottom row contains a hole in column 2. What does 4-Wide have ready?
L: m22/l11-four-wide
- [ ] Fourteen rows
- [x] Zero uninterrupted wall rows
- [ ] Six clearable rows
> Count from the floor. The first wall gap stops the count.
---
Q: The first clear has dropped the wall below target. What can tell 4-Wide to continue?
L: m22/l12-cash-in
- [x] An active combo
- [ ] The piece colour
- [ ] The time since the page opened
> The current board and the current combo can determine a phase.
---
Q: Why does Speed Demon sometimes ask Master for advice?
L: m22/l13-six-three
- [ ] Every move should be a spin
- [x] A cheap search can prove a T setup worth interrupting the build for
- [ ] The well can't take an I
> Borrow a proven opportunity while retaining a separate default strategy.
```
