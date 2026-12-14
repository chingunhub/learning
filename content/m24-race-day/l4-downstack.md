---
title: "Dig down or outrun the tide"
minutes: 14
---

Dig and Survival can share everything you wrote in the previous drill. They only disagree about **when another row should arrive**.

In Dig you have a job with a finish line. Take out 20 garbage rows. Six are visible at first. In Survival the job never ends. Rows come due on a clock that gradually speeds up.

Try the same placements in both modes. If you're clearing something every turn, can pressure still be building?

```viz tide
{}
```

## Count what you dug

The engine says you cleared three lines. Did all three contain garbage?

In Game feel studio we made a copy of every disappearing cell for the renderer. That picture is useful again. Each cell remembers its row and its colour. Filter for `GARBAGE`, then put those row numbers in a `Set`. Two grey cells in row 17 still tell us about just one row.

At first each garbage row removed earns one replacement. After we've supplied twenty in total, stop sending. The last few rows will finally reveal the real floor.

## A deadline that doesn't drift

In Survival the first wave is due at 4000 ms. Suppose we only check after a piece locks, and that happens at 4100 ms. Scheduling the next wave from **now** would move it to 8100. We'd have given the player 100 free milliseconds.

Schedule it from the **previous deadline**. That gives us 8000 ms exactly. Use a loop. The next placement could take long enough to cross three deadlines.

This clock starts to drift. Can you make the second wave report 8000 even though the game only saw it at 8200?

```js trace
let clock = 0;
let due = 4000;
for (const waited of [4100, 3800, 300]) {
  clock += waited;
  if (clock >= due) {
    console.log("Wave due", due, "seen", clock);
    due = clock + 4000;
  }
}
```

Once that's working, replace the 3800 with a long pause of 9200. Watch how many waves the `if` can collect in a single visit.

```quiz
Q: At 12,400 ms, with nothing collected yet, how many deadlines have passed?
- [ ] One because we only checked once
- [ ] Two because the third is at 16,000
- [x] Three at 4000, 8000 and 12000
> At 12000 ms we'll shorten the next interval by 250 ms.
```

## Give a player a reason to keep clearing

At every lock, collect whatever is due. A clear **delays** the rise. It doesn't erase the debt. On the first placement without a clear, deliver up to four waiting rows.

Why wait until a lock? While a piece is moving, raising the well can put a block inside it. Between placements we can raise the settled grid first and then check the new spawn.

A real opponent will soon replace the tide. We'll give you a way to fight off some of those rows for good.

```checkpoint
Q: A Sprint player has 38 lines and clears four. The next piece cannot spawn. Which result should Blockfall show?
L: m24/l1-finish-line
- [x] A finished Sprint
- [ ] A loss on the blocked spawn
- [ ] A race still waiting for exactly 40
> The winning placement crossed the finish line. That takes precedence over asking the player for a new piece.
---
Q: Your first 12 lines took 18,400 ms. A rival needed 19,200 ms. They are now at 15 and you are at 13. Which comparison is fair?
L: m24/l2-splits
- [x] You were 800 ms ahead at 12
- [ ] You are two lines behind at 12
- [ ] You were 800 ms behind at 12
> Compare clocks at the latest distance both have covered. Your time minus theirs is negative when you got there first.
---
Q: The first rising row pushes out one coloured cell. The next rising row pushes out only air. What should the overflow flag say?
L: m24/l3-rising-floor
- [x] True
- [ ] False
- [ ] Use the gap in the second row to decide
> One lost block is enough. A batch must remember any earlier overflow.
```
