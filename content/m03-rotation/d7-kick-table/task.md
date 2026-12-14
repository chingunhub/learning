---
title: 'Drill: your own kick table'
kind: forge
workspace: blockfall
env: node
summary: Write the search that finds a kick, build a kick table of your own, and send every turn through it.
focus: ['src/kicks.js', 'src/game.js']
parts:
  - { title: "Try offsets in order", file: src/kicks.js, symbol: findKick }
  - { title: "Choose a kick order", file: src/kicks.js, symbol: KICKS }
  - { title: "Use the first fit", file: src/game.js, symbol: tryRotate }
readonly: ['src/config.js', 'src/random.js', 'preview.js']
preview: preview.js
needs: [m03/l7-kicks, m03/l6-rotation]
---

Right now a turn that doesn't fit in place is refused. In this drill a refused turn gets a second chance, and a third, from a table that **you** design.

There's one new file, `src/kicks.js`. It holds the table and the function that searches it. Then one function in your `src/game.js` changes to use them.

```viz-flow
{
  colWidth: 190,
  rowHeight: 96,
  nodes: [
    { id: 'turn', label: 'tryRotate', sub: 'src/game.js', col: 0, row: 0, color: '#5aa9e6' },
    { id: 'find', label: 'findKick', sub: 'src/kicks.js', col: 1, row: 0, color: '#f2a65a' },
    { id: 'table', label: 'KICKS', sub: 'your table', col: 1, row: 1, color: '#b388eb' },
    { id: 'hit', label: 'collides', sub: 'once per spot', col: 2, row: 0, color: '#f06c9b' },
  ],
  edges: [
    { from: 'turn', to: 'find', label: 'the turned piece' },
    { from: 'table', to: 'find', label: 'spots to try' },
    { from: 'find', to: 'hit', label: 'does it fit here?' },
  ],
  steps: [
    { focus: ['find', 'find>hit', 'hit'], caption: '**1.** `findKick(grid, piece, kicks)` tries each spot in order and returns the piece at the first one that fits, or `null`.' },
    { focus: ['table', 'table>find'], caption: '**2.** `KICKS` is the list of spots. It starts with "in place". The rest is your design.' },
    { focus: ['turn', 'turn>find', 'find'], caption: '**3.** `tryRotate` hands the turned piece and your table to `findKick`, and keeps whatever comes back.' },
  ],
}
```

Under the well, the preview says what your last turn did, such as `↻ turned, kicked [-1, 0]`. The **Tight spots** button builds a stack with a narrow shaft and a slot, which are good places to test a table. Change the order of your table and try the same turn again: that's how you tune it.

## Your task

### 1. `findKick(grid, piece, kicks)` in `src/kicks.js`

`kicks` is a list of `[dRow, dCol]` pairs. `findKick` goes through them in order.

| Rule | Details |
| --- | --- |
| For each entry | Look at the piece moved by `dRow` rows and `dCol` columns |
| The first one that doesn't collide | Return that moved piece, and stop looking |
| None of them fits | Return `null` |
| An empty list | Return `null` |
| The piece and the list it was given | Not changed. The piece it returns is a new object |

`findKick` uses the `kicks` it is **given**. It doesn't look at `KICKS`.

```js
findKick(grid, piece, [[0, 0], [0, -1]]);
// Fits where it is?   → the piece, same row and col
// Only fits one left? → the piece with col - 1
// Fits at neither?    → null
```

### 2. `KICKS` in `src/kicks.js`

Your table. It already starts with `[0, 0]`, and that entry stays first. Add entries until the table can do all of this:

| A turn that has to work | The kick it needs |
| --- | --- |
| A piece with room turns without moving | In place, first |
| A piece against the left wall | One column right |
| A piece against the right wall | One column left |
| A T lying on the floor stands up | One row up |
| The long piece, standing in the first or last column, lies down | Two columns sideways |
| The long piece, lying on the floor, stands up | Two rows up |

For each wall and floor example, the kick shown in the table should be the first one that fits. Try one-cell corrections before larger ones, then add any extra entries you like. Try a large upward kick in **Tight spots** and see whether a piece can climb out of a shaft.

### 3. `tryRotate` uses the table, in `src/game.js`

| If the turned piece… | Then |
| --- | --- |
| Fits at one of the spots in `KICKS` | It becomes the piece in play, at that spot, and `tryRotate` returns `true` |
| Fits at none of them | Nothing changes, and `tryRotate` returns `false` |

`tryRotate` no longer calls `collides` itself. `findKick` does the asking.

## Try it in play

Record **Tight spots** in **Lab**. Pin the first version, swap the priority of two legal offsets and try the recording again. Find a turn where both lists succeed in different places.

## Hints

### How do I take an entry apart?
Each entry is an array of two numbers. How did other loops in your code unpack `{ row, col }` from each cell? The same idea works with square brackets for an array.

### Making the moved piece
You've built "this piece, moved by `dRow` and `dCol`" before, in `tryMove`. What did that line look like?

### When should findKick stop?
How many fitting spots do you need? What can a function do to stop a loop and answer at the same moment?

### Where does null go?
At what point in the function do you know for sure that nothing fitted? Is that inside the loop or after it?

### findKick ignores the table I pass in
Which variable is your loop going over: the parameter `kicks`, or the constant `KICKS`? They can be different lists.

### My piece jumps sideways in open space
What's the first entry of your table? What does the first entry mean for a piece that fits everywhere?

### The long piece still won't lie down at the wall
Stand it in the first column and count: when it lies down in place, how many of its cells are outside the well? How far does it have to move?

### What does tryRotate do with the answer?
`findKick` gives back a piece or `null`. What should `tryRotate` return in each case, and what becomes `game.piece`?
