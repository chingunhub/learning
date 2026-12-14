---
title: 'Drill: move it, and stop it'
kind: forge
workspace: blockfall
env: node
summary: Write the collision check, send every move through it, and steer the piece with the arrow keys.
focus: ['src/collision.js', 'src/game.js', 'src/input.js']
parts:
  - { title: "Check the destination", file: src/collision.js, symbol: collides }
  - { title: "Try a shift", file: src/game.js, symbol: tryMove }
  - { title: "Check before falling", file: src/game.js, symbol: update }
  - { title: "Connect the arrow keys", file: src/input.js, symbol: handleKey }
readonly: ['src/config.js', 'preview.js']
preview: preview.js
needs: [m02/l4-movement-and-collision, m01/l3-loop-and-gravity]
---

Your piece falls out of the bottom of the well. By the end of this drill it lands on the floor, stops at the walls, rests on top of other blocks, and goes where the arrow keys send it.

There are two new files, `src/collision.js` and `src/input.js`, and you'll change the `src/game.js` you wrote in the last drill.

```viz-flow
{
  colWidth: 200,
  rowHeight: 96,
  nodes: [
    { id: 'key', label: 'handleKey', sub: 'src/input.js', col: 0, row: 0, color: '#b388eb' },
    { id: 'grav', label: 'update', sub: 'gravity, src/game.js', col: 0, row: 1, color: '#f2a65a' },
    { id: 'move', label: 'tryMove', sub: 'src/game.js', col: 1, row: 0, color: '#5aa9e6' },
    { id: 'hit', label: 'collides', sub: 'src/collision.js', col: 2, row: 0, color: '#f06c9b' },
  ],
  edges: [
    { from: 'key', to: 'move', label: 'left, right, down' },
    { from: 'grav', to: 'move', label: 'down' },
    { from: 'move', to: 'hit', label: 'can it be here?' },
  ],
  steps: [
    { focus: ['hit'], caption: '**1.** `collides(grid, piece)` answers the one question. Write this first: everything else leans on it.' },
    { focus: ['move', 'move>hit', 'hit'], caption: '**2.** `tryMove(game, dRow, dCol)` builds a candidate, asks `collides`, and keeps the candidate only if it fits.' },
    { focus: ['grav', 'grav>move', 'move'], caption: '**3.** `update` stops moving the piece itself. Gravity asks `tryMove` for one row down.' },
    { focus: ['key', 'key>move', 'move'], caption: '**4.** `handleKey(game, key)` turns an arrow key into a `tryMove`.' },
  ],
}
```

The preview has blocks in the well to bump into. Click the preview once so it gets your key presses, then use **← → ↓**. Click any cell to add or remove a block. A landed piece just sits there for now, because locking is the next drill: press **Enter** for a new piece.

## Your task

### 1. `collides(grid, piece)` in `src/collision.js`

The standard well has 20 rows. Use `grid.length` for the floor so the same check works in a shorter practice well too.

Returns `true` if the piece is somewhere it can't be, and `false` if it fits. It only looks. It changes nothing.

Check each cell the piece covers. You have a function for that list already.

| A cell of the piece is… | Answer |
| --- | --- |
| Left of the well: `col` below `0` | `true` |
| Right of the well: `col` of `COLS` or more | `true` |
| Below the floor: `row` of `grid.length` or more | `true` |
| On a cell of the grid that isn't `null` | `true` |
| Above the top (`row` below `0`), between the walls | Fine. Don't read the grid there |
| None of the piece's cells is a problem | `false` |

Only the piece's blocks count. The empty parts of its box may be anywhere.

```js
const grid = createGrid();
const piece = createPiece('T');          // row 0, col 3
collides(grid, piece);                   // false
collides(grid, { ...piece, col: -1 });   // true: a block is past the left wall
collides(grid, { ...piece, row: 18 });   // false: its blocks are in rows 18 and 19
collides(grid, { ...piece, row: 19 });   // true: a row of blocks is below the floor
```

### 2. `tryMove(game, dRow, dCol)` in `src/game.js`

Add this function and export it. It tries to move `game.piece` by `dRow` rows and `dCol` columns.

| If the piece, moved, would… | Then |
| --- | --- |
| Fit | The piece moves, and `tryMove` returns `true` |
| Collide | Nothing changes at all, and `tryMove` returns `false` |

A moved piece keeps its `type`, `shape` and `color`. Only `row` and `col` differ.

```js
tryMove(game, 0, -1); // one column left
tryMove(game, 0, 1);  // one column right
tryMove(game, 1, 0);  // one row down
```

### 3. Gravity asks first, in `update`

`update` keeps its drop timer exactly as it is. One thing changes: where it used to move the piece down itself, it now **tries** to move it down one row.

| Before | After |
| --- | --- |
| The piece always drops | The piece drops only if it fits one row lower |
| A long frame drops several rows | A long frame tries several single rows, one after another |

### 4. `handleKey(game, key)` in `src/input.js`

`key` is the key's name, as a string. The preview passes `event.key`.

| `key` | Asks for |
| --- | --- |
| `'ArrowLeft'` | One column left |
| `'ArrowRight'` | One column right |
| `'ArrowDown'` | One row down |
| Anything else | Nothing |

`handleKey` doesn't change `row` or `col` itself, and it doesn't check for walls. It asks `tryMove`, which you'll need to import.

## Try it in play

Use **Lab** to pin a build with **Pin A**. While paused, click to add one obstacle just below your piece and move down. Each press advances the simulation. Now fix your collision check and compare the builds at the same frame. Expand the preview to see both.

## Hints

### Where do I start in collides?
Which function from an earlier drill gives you the piece's cells as a list of `{ row, col }`? What do you want to ask about each one?

### When can collides answer?
How many bad cells does it take to know the answer is `true`? And at what point in the function do you know that none of them was bad?

### It crashes with "Cannot read properties of undefined"
That's `grid[row]` being `undefined`, and then `[col]` being read from it. For which values of `row` is there no such row in the grid? Which of your checks should come before the line that reads the grid?

### The piece stops one row above the floor
Are you testing the piece's cells, or its box? Look at the T's matrix: is there a block in its bottom row?

### A piece above the top
A cell with `row: -1` is allowed. What does `grid[-1]` give you? How can you skip the grid check for that cell and still check it against the walls?

### Making the moved piece
In the lesson, `{ ...piece, col: piece.col - 1 }` made a copy with one field replaced. How would you replace two fields at once, using `dRow` and `dCol`?

### tryMove says true, and the piece hasn't moved
The candidate is a new object. After you find that it fits, what has to happen for the game to use it?

### The piece still falls through the floor
Open `update`. Is there still a line that changes the piece's row directly? What could it call instead?

### The arrow keys do nothing in the preview
Click the preview first, so the key presses go to it. Then check the key names: they are exact, capitals included.

### "tryMove is not defined" in input.js
`tryMove` lives in another file. How do the other files in `src/` get hold of functions from each other? Is `tryMove` exported?
