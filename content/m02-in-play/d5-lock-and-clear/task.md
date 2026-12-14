---
title: 'Drill: lock, clear, next piece'
kind: forge
workspace: blockfall
env: node
summary: Lock a landed piece into the well, clear full rows, start the next piece, and notice when the game is over.
focus: ['src/grid.js', 'src/game.js']
parts:
  - { title: "Write the landing", file: src/grid.js, symbol: lockPiece }
  - { title: "Remove full rows", file: src/grid.js, symbol: clearRows }
  - { title: "Track lines and game over", file: src/game.js, symbol: createGame }
  - { title: "Deal the next piece", file: src/game.js, symbol: landPiece }
  - { title: "Stop or lock", file: src/game.js, symbol: update }
readonly: ['src/config.js', 'src/random.js', 'preview.js']
preview: preview.js
needs: [m02/l5-locking-and-clearing, m02/l4-movement-and-collision]
---

Your piece lands and stays a piece for ever. In this drill it becomes part of the well, full rows vanish, and the next piece arrives. When you're done, the preview is a game you can play, and lose.

You'll add two functions to your `src/grid.js` and one to your `src/game.js`, and make two small changes to functions that are already there.

```viz-flow
{
  colWidth: 190,
  rowHeight: 96,
  nodes: [
    { id: 'update', label: 'update', sub: 'the drop is refused', col: 0, row: 0, color: '#f2a65a' },
    { id: 'land', label: 'landPiece', sub: 'src/game.js', col: 1, row: 0, color: '#5aa9e6' },
    { id: 'lock', label: 'lockPiece', sub: 'src/grid.js', col: 2, row: 0, color: '#7bd389' },
    { id: 'clear', label: 'clearRows', sub: 'src/grid.js', col: 2, row: 1, color: '#f06c9b' },
  ],
  edges: [
    { from: 'update', to: 'land', label: 'landed' },
    { from: 'land', to: 'lock', label: '1st' },
    { from: 'land', to: 'clear', label: '2nd' },
  ],
  steps: [
    { focus: ['lock'], caption: '**1.** `lockPiece(grid, piece)` copies the piece\'s colour into the grid.' },
    { focus: ['clear'], caption: '**2.** `clearRows(grid)` removes full rows and returns how many.' },
    { focus: ['land', 'land>lock', 'land>clear', 'lock', 'clear'], caption: '**3.** `landPiece(game)` uses both, then starts a new piece and checks that it fits.' },
    { focus: ['update', 'update>land', 'land'], caption: '**4.** `update` calls `landPiece` when gravity can\'t move the piece down.' },
  ],
}
```

The preview starts with a gap in the bottom row, right under the first piece: leave it alone and watch what happens when it lands. You can still click cells to add or remove blocks. The **Four rows** button builds four rows with a hole in each; click the holes shut, let a piece lock, and `lines` should go up by four. **Nearly full** gives you a tall stack, to see the end of the game. **Enter** starts a new game.

## Your task

### 1. `lockPiece(grid, piece)` in `src/grid.js`

Add it and export it. It writes the piece into the grid.

| Rule | Details |
| --- | --- |
| Each cell the piece covers | That cell of the grid becomes `piece.color` |
| A cell above the top (`row` below `0`) | Skipped. The piece's other cells are still written |
| Everything else in the grid | Untouched |

Your `grid.js` will need the list of a piece's cells from `src/pieces.js`.

### 2. `clearRows(grid)` in `src/grid.js`

Add it and export it. It changes the grid it is given, and returns a number.

| Rule | Details |
| --- | --- |
| A full row (no `null` in it) | Is removed |
| For each row removed | One new, empty row is added at the top |
| Rows that aren't full | Keep their cells, and end up lower by the number of full rows that were below them |
| The grid afterwards | Still `ROWS` rows of `COLS` cells, and no two rows are the same array |
| Returns | How many rows were removed. `0` if none |

```js
// Rows 18 and 19 are full. Row 17 has blocks in it and a hole.
clearRows(grid); // 2
// Row 19 now holds what row 17 held. Rows 0 and 1 are new and empty.
```

### 3. Two new fields in `createGame`, in `src/game.js`

| Field | Starts as | Meaning |
| --- | --- | --- |
| `lines` | `0` | Rows cleared so far |
| `over` | `false` | `true` once a new piece has no room to start |

### 4. `landPiece(game)` in `src/game.js`

Add it and export it. It does what happens when the piece in play has landed, in this order:

| Step | Details |
| --- | --- |
| Lock | The piece in play is written into `game.grid` |
| Clear | Full rows are cleared, and the count is added to `game.lines` |
| Spawn | `game.piece` becomes a new piece: `createPiece(randomType())` |
| Check | If the new piece collides where it is, `game.over` becomes `true` |

`randomType()` is written for you in `src/random.js`. Open it: it's four lines.

### 5. `update` locks, and stops when the game is over

| Rule | Details |
| --- | --- |
| Gravity's move down is refused | Call `landPiece(game)` |
| Gravity's move down works | Nothing new: the piece just falls |
| `game.over` is `true` | `update` changes nothing: no timer, no piece, no grid |
| The game ends part-way through a long frame | The rest of that frame's drops don't happen |

Only gravity locks a piece. `tryMove` and `handleKey` stay as they are: a refused down-key press must not lock anything.

## Try it in play

In **Lab**, pick **Four rows** and click the empty squares in two adjacent rows shut. Run until the next lock. If a full row survives, rewind and try two separated rows instead. That difference points straight at the direction of the loop. Use **Inspect** and select `grid`. The graph counts locked cells. The tiny well shows which ones stayed put.

## Hints

### Where do the cells come from in lockPiece?
You used a function in `collides` that turns a piece into a list of `{ row, col }`. What do you want to do with each item of that list this time?

### lockPiece crashes for a piece above the top
What is `grid[-1]`? Which cells should you leave out, and how did you leave cells out of the grid check in `collides`?

### How do I know a row is full?
The lesson used an array method that answers "is this true for every item?". What is the question you want to ask of every cell?

### Taking a row out and putting one in
One array method removes an item at an index, and another adds an item at the front. Which did the lesson use for each?

### Two full rows next to each other, and only one clears
After you remove a row and add one on top, which rows have a different index than before? In which direction is your loop walking, and does it ever look at the row that slid into the place it just left?

### A block shows up in two rows at once
Look at where the new empty row is made. Is a fresh array built each time a row is cleared, or is one array made once and reused?

### clearRows returns undefined
Where do you count? What does the function hand back after the loop?

### How does update know the piece has landed?
`tryMove` returns something. What does it return when the move was refused, and where in `update` could you look at that?

### The game keeps changing after it's over
There are two places to think about: the start of `update`, and the loop inside it. If the game ends on the first drop of a long frame, what stops the second?

### The preview says the piece has landed and nothing locks it
Is `landPiece` called anywhere? Is it called for every refused move, or only for gravity's?
