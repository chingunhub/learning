---
title: 'Wall and floor kicks'
minutes: 12
---

Your pieces turn. Now play for a minute and count how often a turn is refused: a T lying on the floor won't stand up, and a long piece standing against the wall won't lie down. Each time, you can see a place right next door where the turned piece would fit.

The rule you wrote is correct, and it feels stubborn. This lesson makes it forgiving.

## The problem

```viz-grid
{
  title: 'A T lying on the floor, asked to turn clockwise',
  size: 26,
  boards: [
    { title: 'Before', rows: ['#......#', '#......#', '#..T...#', '#.TTT..#', '########'], note: 'resting on the floor' },
    { title: 'Turned in place', rows: ['#......#', '#......#', '#..T...#', '#..TT..#', '###T####'], mark: [[4, 3]], note: 'refused: in the floor' },
    { title: 'One row higher', rows: ['#......#', '#..T...#', '#..TT..#', '#..T...#', '########'], note: 'this would fit' },
  ],
}
```

The turned piece doesn't fit **where the box is**. It fits one row up. A player doesn't think about boxes; they pressed "turn" next to plenty of room, and nothing happened.

## The idea: try next door

When the turned piece doesn't fit in place, don't give up. **Nudge it** to a nearby spot and ask again. If that spot is no good, try another. Take the first one that fits.

Each nudge is called a **kick**: the piece "kicks" off the wall or the floor.

```viz-grid
{
  title: 'Trying spots in order, for the T on the floor',
  size: 28,
  rows: ['#......#', '#......#', '#..T...#', '#.TTT..#', '########'],
  steps: [
    { caption: 'Try 1: turned, **in place**. One block is in the floor. No.', rows: ['#......#', '#......#', '#..T...#', '#..TT..#', '###T####'], mark: [[4, 3]] },
    { caption: 'Try 2: turned, and **one column left**. Still in the floor. No.', rows: ['#......#', '#......#', '#.T....#', '#.TT...#', '##T#####'], mark: [[4, 2]] },
    { caption: 'Try 3: turned, and **one column right**. No.', rows: ['#......#', '#......#', '#...T..#', '#...TT.#', '####T###'], mark: [[4, 4]] },
    { caption: 'Try 4: turned, and **one row up**. Every block is inside and free. **Yes.**', rows: ['#......#', '#..T...#', '#..TT..#', '#..T...#', '########'] },
    { caption: 'The piece is now turned **and** one row higher. The player just sees a piece that stood up.', rows: ['#......#', '#..T...#', '#..TT..#', '#..T...#', '########'] },
  ],
}
```

## A kick table

A nudge is two numbers: how many rows, and how many columns. You've used that pair before, as `dRow` and `dCol` in `tryMove`.

```js
[0, -1]  // no rows, one column left
[-1, 0]  // one row up, no columns
```

The list of nudges to try, **in order**, is a **kick table**. It's plain data:

```js trace
const KICKS = [
  [0, 0],  // in place
  [0, -1], // one left
  [0, 1],  // one right
  [-1, 0], // one up
];

const start = { row: 9, col: 0 };
for (const [dr, dc] of KICKS) {
  console.log(start.row + dr, start.col + dc);
}
```

The two names in `[dr, dc]` take the first and second entries of one pair. This example prints every candidate so you can compare them. The real search will stop at the first one that fits.

The rule for using it is short enough to say in one breath: **go down the list, and the first spot that fits wins. If none fits, the turn is refused.**

```quiz
Q: A kick table starts with `[0, -1]` and has `[0, 0]` second. A piece in open space is turned. What does the player see?
- [ ] The piece turns in place
- [x] The piece turns and jumps one column left, every time
- [ ] The turn is refused
> In open space every spot fits, so the first entry always wins. That's why "in place" belongs at the top of the table: a piece should only be nudged when it has to be.
```

## The order is a design decision

There is no correct kick table. The order says what **you** think should happen when there's a choice, and it changes how the game feels.

| Entry | What it's for | What it costs |
| --- | --- | --- |
| `[0, 0]` first | A turn with room doesn't move the piece | Nothing. It's always first |
| One left, one right | Turning against a wall or a stack | The piece shifts sideways a little |
| One up | Turning while resting on the floor or the stack | Pieces can climb, a row at a time |
| Two sideways, two up | The long piece, which sticks out further | Bigger jumps look odd if they come too early |

Left before right, or right before left? Sideways before up, or up first? Try both and you'll feel the difference. Yours is one list, and it's yours to tune.

In **Fork**, the block under the T is in the way of the turn. Predict which column the T will finish in. Run the search, switch the order and run it again. Then try the same switch on the floor. Can it make a difference there?

```viz kicks
```

Most published games go further: a different list for each piece and for each turn. That's the next step, and it's where the famous twists come from. It only makes sense once this one is working, because it reuses the search you're about to write without changing a line of it.

## The long piece needs more room

```viz-grid
{
  title: 'A long piece standing against the left wall, asked to lie down',
  size: 26,
  boards: [
    { title: 'Before', rows: ['#I.....#', '#I.....#', '#I.....#', '#I.....#', '########'], note: 'in the first column' },
    { title: 'In place', rows: ['#......#', '#......#', 'IIII...#', '#......#', '########'], mark: [[2, 0]], note: 'through the wall' },
    { title: 'Kicked one right', rows: ['#......#', '#......#', '#IIII..#', '#......#', '########'], note: 'fits' },
  ],
}
```

Depending on which column of its box the long piece stands in, it can stick out by **two** cells when it turns, and one nudge isn't enough. That's why a table usually ends with a few bigger kicks. They sit at the bottom so that they're only reached when nothing smaller worked.

## Finding the kick: one small function

Split the job the way you've split every job so far. One function knows nothing about rotation or the game. It gets a piece, a grid and a table, and it answers one question:

```js
findKick(grid, piece, kicks);
// The piece moved to the first spot in `kicks` where it fits,
// or null if it fits nowhere.
```

`null` is the honest answer for "there isn't one". The caller checks for it:

```js
const placed = findKick(game.grid, turned, KICKS);
if (placed === null) return false; // the turn is refused
game.piece = placed;
```

Because the table is passed **in**, the function works with any table at all: yours, a test's, or one you're trying out for five minutes. That's the same reason `update` was handed `dt` in step 3. A function that's given what it needs is easy to check and easy to change.

```quiz
Q: `findKick` is called with a piece that fits where it is, and a table whose first entry is `[0, 0]`. What does it return?
- [ ] `null`, because no kick was needed
- [x] The piece, at the same row and column
- [ ] The piece, moved by the last entry in the table
> "In place" is just the first spot on the list, and it fits, so it wins. `null` only means that **no** entry fitted.
```

## How generous should it be?

More kicks make the game more forgiving. They can also make it silly:

- **Too few**, and turns are refused next to open space. That's where you are now.
- **Too many**, and pieces hop over gaps or climb out of holes. Each up-kick lifts the piece a row, so a player can turn again and again to stay in the air.

That last one matters later, when you add a delay before a piece locks. For now, keep the table short: in place, one to each side, one up, and a few bigger ones for the long piece.

```quiz
Q: A kick table has six entries. A piece is turned, and entries 1, 2 and 3 collide, entry 4 fits, and entry 5 would fit too. Where does the piece end up?
- [ ] At entry 5, the last one that fits
- [x] At entry 4, the first one that fits
- [ ] Halfway between the two
> The search stops at the first spot that fits. Entries 5 and 6 are never looked at.
```

Next you'll write `findKick`, build your own table, and send every turn through it.
