---
title: 'Kick tables by piece and by turn'
minutes: 15
---

Your kick list works. A piece against a wall turns, and a T on the floor stands up. It also has a ceiling, and you may have felt it already: every kick in it goes sideways or up. Nothing ever sends a piece **down**, or **diagonally**, into a gap.

The most satisfying moves in games like this live exactly there. This lesson replaces your one list with the system that most modern falling-block games share. Players call it **SRS**. Its trick is simple to state: the list of kicks depends on **which piece** is turning and **which way it's turning**.

## The move your list can't make

```viz-grid
{
  title: 'A T-shaped pocket, three rows deep, under an overhang',
  size: 26,
  boards: [
    { title: 'Before', rows: ['........', '...TJ...', '..TTT...', 'SSSS.LLL', 'SSS..LLL', 'IIII.OOO'], note: 'resting on the stack' },
    { title: 'After one turn', rows: ['........', '....J...', '........', 'SSSSTLLL', 'SSSTTLLL', 'IIIITOOO'], note: 'three rows complete' },
  ],
}
```

The T is lying on top of the stack. The pocket is below it and to the side, with a block hanging over the way in. No amount of sliding or dropping gets a piece in there. One turn does, if the game is willing to try the right place: **two rows down and one column across**.

Your list would never look there. To fix that properly, the game needs to know two things it doesn't know yet.

## Which way is it facing?

Until now a piece has been a shape and a position. Turning replaced the shape and that was that: the game couldn't tell a T pointing right from one pointing left without studying the matrix.

So a piece gets one more field, its **facing**: a number from 0 to 3.

```viz-grid
{
  title: 'The four facings of a T. Clockwise goes up by one.',
  size: 24,
  boards: [
    { title: '0', rows: ['.T.', 'TTT', '...'], box: [0, 0, 3], note: 'as it starts' },
    { title: '1', rows: ['.T.', '.TT', '.T.'], box: [0, 0, 3], note: 'pointing right' },
    { title: '2', rows: ['...', 'TTT', '.T.'], box: [0, 0, 3], note: 'pointing down' },
    { title: '3', rows: ['.T.', 'TT.', '.T.'], box: [0, 0, 3], note: 'pointing left' },
  ],
}
```

A clockwise turn adds one, and after 3 comes 0 again. A counter-clockwise turn takes one away, and before 0 comes 3. Numbers that go round in a circle like the hours on a clock are what the remainder operator `%` is for:

```js
(3 + 1) % 4; // 0: clockwise from facing 3 wraps round to 0
(1 + 1) % 4; // 2
```

Going the other way needs one extra step, because JavaScript's `%` keeps a minus sign: `(0 - 1) % 4` is `-1`, not `3`. Add a whole lap first and the problem is gone:

```js trace
const rotation = 0;
const direction = -1;
const raw = (rotation + direction) % 4;
const to = (rotation + direction + 4) % 4;
console.log(raw, to);
```

```quiz
Q: A piece faces 3 and is turned clockwise twice. Which way does it face?
- [ ] 5
- [x] 1
- [ ] 2
> `(3 + 1) % 4` is 0, and `(0 + 1) % 4` is 1. There are only four facings, so the count wraps round.
```

## A list for each turn

With a facing, every quarter turn has a name: where it starts and where it ends.

| Clockwise | Counter-clockwise |
| --- | --- |
| `0>1`, `1>2`, `2>3`, `3>0` | `0>3`, `3>2`, `2>1`, `1>0` |

That's eight turns, and in this system each one has **its own list of five places to try**. Here is the list for one of them, a T, S, Z, J or L turning from facing 0 to facing 1. Every entry is `[dRow, dCol]`, as in your own list:

| Try | Kick | In words | What it's for |
| --- | --- | --- | --- |
| 1 | `[0, 0]` | In place | A turn with room |
| 2 | `[0, -1]` | One left | Something is in the way on the right |
| 3 | `[-1, -1]` | One left, one up | The piece is resting on something: lift it over |
| 4 | `[2, 0]` | Two down | There's a gap right below |
| 5 | `[2, -1]` | Two down, one left | There's a gap below and to the side |

The first three are your list's ideas, in a different order. The last two are new, and they're the ones that make spins. A piece is only sent downwards when everything above has failed, so the down kicks never fire in open play. They fire when the piece is boxed in by the stack and there's a hole underneath: exactly the moments a player has set up on purpose.

## The triple twist, try by try

Here is the pocket from the top of the lesson again. The T turns counter-clockwise, from facing 0 to facing 3. That's the mirror image of the turn in the table, so each sideways kick goes **right** where the table says left.

```viz-grid
{
  title: 'A T turning from facing 0 to facing 3, next to the pocket',
  labels: 'index',
  size: 28,
  rows: ['........', '...TJ...', '..TTT...', 'SSSS.LLL', 'SSS..LLL', 'IIII.OOO'],
  steps: [
    { caption: 'The T is at rest, facing 0. The player turns it counter-clockwise.', rows: ['........', '...TJ...', '..TTT...', 'SSSS.LLL', 'SSS..LLL', 'IIII.OOO'] },
    { caption: 'Try 1, **in place**: its lowest block would be in the stack. No.', rows: ['........', '...TJ...', '..TT....', 'SSST.LLL', 'SSS..LLL', 'IIII.OOO'], mark: [[3, 3]] },
    { caption: 'Try 2, **one right**: its top block would be in the overhang. No.', rows: ['........', '....T...', '...TT...', 'SSSSTLLL', 'SSS..LLL', 'IIII.OOO'], mark: [[1, 4]] },
    { caption: 'Try 3, **one right, one up**: still in the overhang. No.', rows: ['....T...', '...TT...', '....T...', 'SSSS.LLL', 'SSS..LLL', 'IIII.OOO'], mark: [[1, 4]] },
    { caption: 'Try 4, **two down**: three of its blocks would be in the stack. No.', rows: ['........', '....J...', '........', 'SSST.LLL', 'SSTT.LLL', 'IIIT.OOO'], mark: [[3, 3], [4, 2], [5, 3]] },
    { caption: 'Try 5, **two down, one right**: every block lands in the pocket. **Yes.** Three rows are complete.', rows: ['........', '....J...', '........', 'SSSSTLLL', 'SSSTTLLL', 'IIIITOOO'] },
  ],
}
```

Nothing about the **search** is new. It's the `findKick` you wrote in the last step: go down the list, and the first place that fits wins. All the cleverness is in the data it's handed.

```quiz
Q: The fifth kick in a list sends a piece two rows down. A piece is turned in open space, high above the stack. Does it drop two rows?
- [ ] Yes, the fifth kick always applies
- [x] No: the first try, in place, fits, and the search stops there
- [ ] Only if it's a T
> The list is searched in order and the first fit wins. In open space that's always the first entry. The later kicks are only reached when every earlier one collides.
```

Now remove the single block above the slot. **Predict which test will win** before you flip the switch.

```viz triple
{}
```

## Eight lists from one

Writing eight lists of five by hand would be dull, and easy to get wrong. You don't have to. There's a pattern in them, and it comes from two ideas of fairness.

**A reverse turn offers the opposite offsets.** If the list for 0 to 1 offers one cell left, the list for 1 to 0 offers one cell right at the same position in the list. Flipping both signs of every offset is called **negating** the list.

The search starts from the piece's current position on every turn. Try a flat T on the floor. Turning it clockwise kicks it one row up and one column left. Turn it back and its flat shape already fits there. It faces its original direction and stays in the new spot.

**A mirror-image turn should give a mirror-image result.** Facing 3 is facing 1 seen in a mirror. So a turn into facing 3 uses the list for a turn into facing 1 with the sideways part flipped and the up-and-down part left alone. Call that **mirroring** it.

| Offset | `[0, -1]` | `[-1, -1]` | `[2, 0]` | `[2, -1]` |
| --- | --- | --- | --- | --- |
| Negated: both signs flip | `[0, 1]` | `[1, 1]` | `[-2, 0]` | `[-2, 1]` |
| Mirrored: only the column flips | `[0, 1]` | `[-1, 1]` | `[2, 0]` | `[2, 1]` |

Call the one list you were shown **A**. Every other list for these five pieces is A put through one or both of those:

| The turn goes… | Turns | List |
| --- | --- | --- |
| **Into** facing 1 | `0>1`, `2>1` | A |
| **Out of** facing 1 | `1>0`, `1>2` | A, negated |
| **Into** facing 3 | `0>3`, `2>3` | A, mirrored |
| **Out of** facing 3 | `3>0`, `3>2` | A, mirrored and then negated |

Every quarter turn goes between a lying-down facing (0 or 2) and a standing-up one (1 or 3), so those four rows cover all eight turns.

Both transforms are the same small job you might already guess: make a new list by changing every pair. The array method for "a new list, with something done to each item" is `map`:

```js
[1, 2, 3].map((n) => n * 10); // [10, 20, 30]. The original is untouched
```

```quiz
Q: The list for `0>1` starts `[0, 0], [0, -1], [-1, -1]`. What does the list for `1>0`, the turn straight back, start with?
- [ ] `[0, 0], [0, -1], [-1, -1]`: the same list
- [x] `[0, 0], [0, 1], [1, 1]`: every sign flipped
- [ ] `[0, 0], [0, 1], [-1, 1]`: only the columns flipped
> Negating flips both signs. On the reverse turn the first offset that fits wins, starting with the attempt in place. Flipping only the columns gives the mirror used for facing 3.
```

## The long piece and the square

Two pieces don't fit that table.

**The square** looks the same in every facing. Turning it should never move it, so its list is one entry long: in place.

**The long piece** is the odd one. The other five turn around a block: the centre of their 3×3 box. The long piece's box is 4×4, and its centre is a **corner between four cells**, so its blocks land in different columns and rows as it turns. It gets two base lists of its own, and negating builds the rest:

```viz-grid
{
  title: 'The long piece lands in a different row or column in each facing',
  size: 20,
  boards: [
    { title: '0', rows: ['....', 'IIII', '....', '....'], box: [0, 0, 4] },
    { title: '1', rows: ['..I.', '..I.', '..I.', '..I.'], box: [0, 0, 4] },
    { title: '2', rows: ['....', '....', 'IIII', '....'], box: [0, 0, 4] },
    { title: '3', rows: ['.I..', '.I..', '.I..', '.I..'], box: [0, 0, 4] },
  ],
}
```

You'll be given all three base lists as data. Your job is the part that's actually interesting: the two transforms, the tables built from them, and the lookup.

## Looking a list up

A table of eight named lists is an **object** whose keys are the turns' names:

```js
const TABLE = {
  '0>1': A,
  '1>0': negateKicks(A),
  // … six more
};

TABLE['0>1']; // the list for that turn
```

To build the key from two numbers, a template string does it:

```js
const key = `${from}>${to}`; // from 0, to 1: the text '0>1'
```

So choosing the kicks for a turn is three questions, in order: is it the square? Is it the long piece? Then look up the turn in the right table.

## What this changes, and what it doesn't

| Rule | Before | After |
| --- | --- | --- |
| A piece knows its facing | No | `rotation`, 0 to 3 |
| The kicks to try | One list, always | A list chosen by piece and by turn |
| `findKick` | | **Not touched** |
| `collides`, `tryMove`, gravity, locking | | **Not touched** |

That's the reward for handing `findKick` its table as a parameter in the last step. The search doesn't know or care that the list it's given is now picked from sixteen.

One thing will feel different straight away. A T lying on the floor used to stand up in place, one row higher. Now it stands up one row higher **and one column over**, because that's the third entry in its list. It's the standard behaviour, and after a few games it's the one your hands will expect.

Next you'll give pieces a facing, write the two transforms, build the tables, and choose a list for every turn. The preview has set-ups for the triple twist and a few other tricks, ready to try.

```checkpoint
Q: Keep a reference to the original matrix, call your turn helper and compare both pictures. Why is it useful to build a fresh matrix?
L: m03/l6-rotation
- [x] A rejected turn can leave the old piece exactly as it was
- [ ] Arrays can only store one rotation
- [ ] Clockwise turns require different colours
> Trying a change is much easier when failure just means discarding the candidate.
---
Q: A move upwards by one row fails. The next candidate is one column left. Where should that second test start?
L: m03/l7-kicks
- [x] At the original position
- [ ] At the failed raised position
- [ ] At the spawn position
> Each offset is an alternative measured from the same start. Adding offsets together creates a kick you never listed.
---
Q: A T and an I both turn clockwise from orientation 3. Which information selects the kick list?
L: m03/l7b-kick-tables
- [x] The piece family and transition `3>0`
- [ ] Only the final orientation 0
- [ ] The clockwise list from orientation 0
> The wrap from 3 to 0 is a distinct transition. Different families can need different offsets for it.
```
