---
title: 'Where will it land?'
minutes: 10
---

Your game has every rule it needs. What it lacks now is **feel**: the small things that make the difference between a game that works and a game that's nice to play. The next three steps are all about that.

This one adds two things players expect without ever thinking about them: a faint **ghost** that shows where the piece will land, and a **hard drop** that sends it there at once. Both come from a single question.

## One question, again

> How far can this piece fall?

You could answer it with what you already have. Ask `collides` about the piece one row down. If that's fine, ask about two rows down. Keep going until the answer is "no", and count how many times it was "yes".

```viz-grid
{
  title: 'Counting how far a T can fall',
  labels: 'index',
  size: 28,
  rows: ['..T...', '.TTT..', '......', '......', '......', 'JJ..LL', 'JJ.LLL'],
  steps: [
    { caption: 'The T is at row 0. Could it be **one** row lower? Nothing in the way: yes. Count 1.', rows: ['......', '..T...', '.TTT..', '......', '......', 'JJ..LL', 'JJ.LLL'], mark: [[1, 2], [2, 1], [2, 2], [2, 3]] },
    { caption: '**Two** rows lower? Yes. Count 2.', rows: ['......', '......', '..T...', '.TTT..', '......', 'JJ..LL', 'JJ.LLL'], mark: [[2, 2], [3, 1], [3, 2], [3, 3]] },
    { caption: '**Three** rows lower? Yes. Count 3.', rows: ['......', '......', '......', '..T...', '.TTT..', 'JJ..LL', 'JJ.LLL'], mark: [[3, 2], [4, 1], [4, 2], [4, 3]] },
    { caption: '**Four** rows lower? No: one of its blocks would be on a block that is already there. Stop.', rows: ['......', '......', '......', '......', '..T...', 'JTTTLL', 'JJ.LLL'], mark: [[5, 1]] },
    { caption: 'The last "yes" was 3, so the drop distance is **3**. The piece would come to rest at row 0 + 3.', rows: ['......', '......', '......', '..T...', '.TTT..', 'JJ..LL', 'JJ.LLL'] },
  ],
}
```

That count is the **drop distance**. A piece that's already resting has a drop distance of `0`.

A loop that runs "while something is still true" is a `while` loop:

```js trace
const floor = 6;
const row = 2;
let count = 0;
while (row + count + 1 < floor) {
  count += 1;
}
console.log(row, count, row + count);
```

This one-cell toy can occupy rows 0 to 5. Follow the extra `+ 1` in the condition. Replace `<` with `<=` and check whether the final row is still legal.

Nothing about the real piece changes while you count. Every question is asked about a **candidate**, a copy at a lower row, exactly like in `tryMove`.

```quiz
Q: A piece is resting on the floor. What is its drop distance?
- [x] 0
- [ ] 1
- [ ] It has none, so the function should return `null`
> One row lower already collides, so the loop never counts. Zero is a perfectly good distance: it means "it lands where it is".
```

## The ghost

The ghost is the same piece, drawn at `row + dropDistance`, faintly. It needs no new game data at all: it's worked out fresh each time the frame is drawn.

To draw something faintly, the canvas has a setting called `globalAlpha`. It goes from `0` (invisible) to `1` (solid), and it applies to everything drawn after you set it.

```js trace
const ctx = document.querySelector('canvas').getContext('2d');
ctx.fillStyle = '#73e8dd';
ctx.globalAlpha = 0.25;       // a quarter solid
ctx.fillRect(61, 91, 28, 28); // ghost
ctx.globalAlpha = 1;          // back to solid
ctx.fillRect(61, 1, 28, 28);  // falling block
console.log(ctx.globalAlpha);
```

Use **Step through** to compare the two blocks. Pin that run and delete only the line that restores opacity. Before you run again, predict which rectangle will change.

> [!WARNING] Settings stay set
> The context is like a pen: once you change it, it stays changed until you change it back. Forget to set `globalAlpha` back to 1 and **everything** drawn afterwards is faint too: the real piece, and the whole well on the next frame. Whenever you change a setting for one job, put it back when the job is done.

The order of drawing matters too. Later paint covers earlier paint:

| Order | Drawn | Why there |
| --- | --- | --- |
| 1 | The well | It's the background |
| 2 | The ghost | On top of the empty cells |
| 3 | The piece | On top of the ghost, when the two overlap |

```quiz
Q: The ghost is drawn with `globalAlpha` at 0.25, and the setting is never put back. What does the player see on the next frame?
- [ ] Nothing changes: each frame starts fresh
- [x] The well and the piece are faint too
- [ ] The ghost is invisible
> The context keeps its settings from one frame to the next. Only the pixels are repainted. A setting left at 0.25 is still 0.25 when `drawGrid` runs again.
```

Checking from the bottom up is tempting. Try the gap below the shelf and see which question that search would answer.

```viz ghost
{}
```

## The hard drop

A hard drop is two things you can already do, one after the other:

1. Move the piece down by its drop distance.
2. Land it, right away.

```js
// 1. all the way down
// 2. landPiece(game)
```

There's no waiting for gravity's next tick. The player has said "there, now", and the piece locks on the spot.

One detail: the drop timer. Say it holds 480 of the 500 milliseconds a drop costs when the player hard-drops. If you leave it, the **new** piece falls its first row after only 20 ms. Each piece should get a full interval at the top, so a hard drop sets the timer back to `0`.

Wait: didn't step 3 say never to reset the timer? It said not to reset it **when paying for a drop**, because the leftover time really passed and belongs to the same piece. Here a different piece is starting. Nothing is owed to it.

## Compare the three ways down

| Action | What moves the piece | Locks? |
| --- | --- | --- |
| Gravity | One row per interval | When a drop is refused |
| Down key | One row per press | No |
| Hard drop | All the way, at once | Yes, immediately |

```quiz
Q: The ghost and the hard drop both need to know where the piece ends up. How many functions should work that out?
- [ ] Two: drawing code and game code shouldn't share
- [x] One, used by both
- [ ] None: the ghost can just be drawn on the bottom row
> If the ghost and the hard drop each had their own idea of "where it lands", sooner or later they'd disagree, and the piece would land somewhere the ghost didn't show. One function means the ghost can't lie.
```

Next you'll write the drop distance, draw the ghost, and put the hard drop on the space bar.
