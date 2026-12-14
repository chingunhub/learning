---
title: 'Levels and speed'
minutes: 10
---

Your game is the same at minute ten as at second one. A beginner finds it tense for a while. Anyone who has played for an evening could keep it going for ever, and "for ever" is another word for boring.

A good game gets harder exactly as fast as the player gets better. For a falling-block game there's one obvious dial to turn: **how fast the pieces fall**.

## A level is a count of lines

The simplest fair measure of progress is the one you already keep: lines cleared. Every ten lines, the level goes up by one.

| Lines cleared | 0 to 9 | 10 to 19 | 20 to 29 | 30 to 39 |
| --- | --- | --- | --- | --- |
| Level | 1 | 2 | 3 | 4 |

There's nothing to store and update by hand here. The level can be **worked out** from the lines, whenever you need it:

```js
Math.floor(lines / 10) + 1
```

`Math.floor` rounds down, so 0 to 9 lines all give `0`, plus one is level 1. At 10 lines the division reaches `1`, and the level becomes 2.

A value that can be worked out from another is called a **derived** value. Deriving it means it can never be wrong: there's no way for the level and the lines to disagree. The game still keeps `game.level` so that everything else can read it, and it's refreshed from the lines in one place, after each landing.

```quiz
Q: A player has 19 lines and clears 4 rows with one piece. Using `Math.floor(lines / 10) + 1`, what level are they on afterwards?
- [ ] 2
- [x] 3
- [ ] 4
> `19 + 4 = 23`, and `Math.floor(23 / 10)` is 2, plus one is 3. The level is worked out from the total, so it doesn't matter that the clear jumped past 20.
```

## How much faster?

Level 1 drops a row every 500 ms. What should level 2 be? There are two natural ways to speed up, and one of them breaks.

```compare
--- ✘ Take the same amount off each level
// 500, 450, 400, 350, … 50, 0, -50
// Level 11 has an interval of 0.
// And the last steps are brutal:
// 100 → 50 doubles the speed.
--- ✔ Multiply by the same amount each level
// 500, 400, 320, 256, 205, 164, …
// Each level is 20% quicker than
// the one before. It never
// reaches 0.
```

Subtracting a fixed amount feels gentle at first and then falls off a cliff. Multiplying by a fixed fraction makes every level-up feel like the same size of step, because each one is the same **percentage** quicker.

"Multiply by 0.8, once for each level above the first" is a power:

```js trace
for (const level of [1, 2, 3, 20]) {
  const ms = 500 * 0.8 ** (level - 1);
  console.log(level, ms);
}
```

`**` is "to the power of". At level 1 the power is 0, and anything to the power 0 is 1, so the interval is 500. At level 3 it's `500 × 0.8 × 0.8`.

| Level | Sum | Interval |
| --- | --- | --- |
| 1 | `500 × 0.8⁰` | 500 ms |
| 2 | `500 × 0.8¹` | 400 ms |
| 3 | `500 × 0.8²` | 320 ms |
| 5 | `500 × 0.8⁴` | 204.8, rounded to 205 ms |
| 10 | `500 × 0.8⁹` | 67 ms |

Two finishing touches. The sum gives fractions, so round it to a whole millisecond with `Math.round`. And it should stop somewhere: below about 50 ms the game is past what a person can play, so there's a floor. `Math.max(a, b)` gives the larger of two numbers, which is how you say "never less than".

```quiz
Q: The interval is "500 times 0.8 to the power of (level − 1), but never less than 50". At level 30 the sum gives about 0.8 ms. What is the interval?
- [ ] 0.8 ms
- [ ] 1 ms, after rounding
- [x] 50 ms: the floor
> `Math.max(50, …)` picks the larger of the two. Once the curve drops under the floor, the floor wins, and every level from there on plays at the same speed.
```

## You built the dial already

Changing the speed is one assignment, because of a decision in step 3. `update` has always read `game.dropInterval`, never the constant. So:

```js
game.dropInterval = dropIntervalFor(game.level);
```

and gravity, soft drop and everything else follow along with no other change. Lock delay matters more with every level, too: at 67 ms a row, that half-second on the ground is the only thinking time there is.

## Harder should pay more

A double cleared at level 8, with pieces falling six times as fast, is worth more than the same double at level 1. The usual rule is as simple as it gets: **multiply the points by the level**.

| Clear | Level 1 | Level 4 |
| --- | --- | --- |
| Two rows | 250 | 1000 |
| A spin that clears two rows | 950 | 3800 |

That covers the points for clears, combos and spins. Hard-drop points stay as they are: they reward speed of hand, and the game is already supplying the speed.

One detail about order. The piece that takes the player from 9 lines to 11 was placed **at level 1**, under level 1's gravity. It's scored at level 1, and the level goes up afterwards.

```viz-flow
{
  colWidth: 185,
  rowHeight: 96,
  nodes: [
    { id: 'clear', label: 'Clear', sub: 'count the rows', col: 0, row: 0, color: '#f2a65a' },
    { id: 'score', label: 'Score', sub: 'points × the level', col: 1, row: 0, color: '#7bd389' },
    { id: 'level', label: 'Level', sub: 'worked out from lines', col: 2, row: 0, color: '#b388eb' },
    { id: 'speed', label: 'Speed', sub: 'a new drop interval', col: 3, row: 0, color: '#5aa9e6' },
  ],
  edges: [
    { from: 'clear', to: 'score' },
    { from: 'score', to: 'level' },
    { from: 'level', to: 'speed' },
  ],
  steps: [
    { focus: ['clear'], caption: 'A piece lands and its rows are cleared and counted, as now.' },
    { focus: ['clear>score', 'score'], caption: 'The points are multiplied by the level the piece was **played at**: the level as it stands.' },
    { focus: ['score>level', 'level'], caption: 'Only then is the level refreshed from the new line total.' },
    { focus: ['level>speed', 'speed'], caption: 'And the drop interval is set from the level. The next piece falls at the new speed.' },
  ],
}
```

```quiz
Q: A player on level 1 with 8 lines clears 2 rows. `LINE_POINTS[2]` is 250. How many points is the clear worth, and what level are they on afterwards?
- [x] 250 points, and level 2
- [ ] 500 points, and level 2
- [ ] 250 points, and level 1
> The clear is scored at the level it was played at, level 1, so it's `250 × 1`. Then the level is worked out from 10 lines, which gives 2.
```

Try crossing a level boundary with a double. Which level sets the price, and which one sets the next fall interval?

```viz curve
{}
```

Next you'll write the two small functions, a level from lines and an interval from a level, and wire them into the landing. The preview has a button that hands you ten lines at a time, so you can feel the curve without playing for an hour.
