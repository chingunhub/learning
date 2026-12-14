---
title: 'Drill: turn a piece'
kind: forge
workspace: blockfall
env: node
summary: Write the two quarter turns, send a turn through the collision check, and put it on the keyboard.
focus: ['src/rotate.js', 'src/game.js', 'src/input.js']
parts:
  - { title: "Turn right", file: src/rotate.js, symbol: rotateRight }
  - { title: "Turn left", file: src/rotate.js, symbol: rotateLeft }
  - { title: "Test the rotated pose", file: src/game.js, symbol: tryRotate }
  - { title: "Bind the turn keys", file: src/input.js, symbol: handleKey }
readonly: ['src/config.js', 'src/random.js', 'preview.js']
preview: preview.js
needs: [m03/l6-rotation, m02/l5-locking-and-clearing]
---

Time to turn pieces. There's one new file, `src/rotate.js`, with two small functions of pure grid maths. Then a turn becomes a move in your `src/game.js`, and three keys in your `src/input.js`.

```
rotateRight              rotateLeft

1 2 3      7 4 1         1 2 3      3 6 9
4 5 6  →   8 5 2         4 5 6  →   2 5 8
7 8 9      9 6 3         7 8 9      1 4 7
```

The preview draws the piece's box as a dashed square, so you can watch the blocks turn inside it while the box stays put. Under the well it says what your last turn did. The **Tight spots** button builds a stack with holes that only a turned piece fits.

## Your task

### 1. `rotateRight(matrix)` in `src/rotate.js`

A quarter turn **clockwise**.

| Rule | Details |
| --- | --- |
| Returns | A new matrix, the same size as the one it was given |
| Row `r` of the result | Column `r` of `matrix`, read from the bottom up |
| The matrix it was given | Not changed: not its rows, not its cells |
| Any size | 2×2, 3×3 and 4×4 all work. Use `matrix.length`, not a fixed number |

### 2. `rotateLeft(matrix)` in `src/rotate.js`

A quarter turn **counter-clockwise**, with the same rules. Row `0` of the result is the **last** column of `matrix`, read from the top down.

```js
const T = [
  [0, 1, 0],
  [1, 1, 1],
  [0, 0, 0],
];
rotateRight(T); // [[0, 1, 0], [0, 1, 1], [0, 1, 0]]   pointing right
rotateLeft(T);  // [[0, 1, 0], [1, 1, 0], [0, 1, 0]]   pointing left
```

### 3. `tryRotate(game, direction)` in `src/game.js`

Add it and export it. `direction` is `1` for clockwise and `-1` for counter-clockwise.

| If the piece, turned, would… | Then |
| --- | --- |
| Fit | The piece in play has the turned shape, and `tryRotate` returns `true` |
| Collide | Nothing changes at all, and `tryRotate` returns `false` |

A turned piece keeps its `type`, `color`, `row` and `col`. Only `shape` differs.

### 4. Three more keys in `handleKey`, in `src/input.js`

| `key` | Asks for |
| --- | --- |
| `'ArrowUp'` | A turn clockwise |
| `'x'` | A turn clockwise |
| `'z'` | A turn counter-clockwise |

The three arrow keys you already have stay as they are.

## Try it in play

Point a piece one way, then turn it four times away from the walls. Does it land back in the same cells? Repeat on the next piece of that type. A changed starting shape is a clue that an earlier turn wrote into shared data.

## Hints

### How do I build a new matrix?
`createGrid` in your `src/grid.js` builds an array of rows from nothing, with two loops. What would change if each cell were read from another matrix instead of being `null`?

### Which cell do I read for rotateRight?
The lesson followed the `7` and the `4` from "before" to "after" and ended with a rule for `after[r][c]`. What was it? Try it by hand on the `1` before you type it.

### Working out rotateLeft
Use the number picture in the brief. Where does the `3` land, and where did it come from? Where does the `6` land, one step to its right? As `c` goes up in the result, which index of the old matrix goes up, and which one stays put?

### My turned piece is a mirror image
Did the rows come out in the wrong order, or the cells within each row? Compare your output for the 1-to-9 matrix with the picture, one row at a time.

### Later T pieces start out sideways
Every T shares the one matrix in `SHAPES.T`. Does your rotate function write into the matrix it was given, or only read from it?

### Making the turned piece in tryRotate
In `tryMove` you made a copy of the piece with two fields replaced. Which one field is different for a turn?

### Choosing between the two functions
`direction` is `1` or `-1`. Which function goes with which?

### The keys do nothing
Key names are exact. `'x'` and `'X'` are different strings: which one does the brief ask for?
