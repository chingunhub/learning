---
title: 'Drill: kick tables by piece and by turn'
kind: forge
workspace: blockfall
env: node
summary: Give pieces a facing, build a kick list for every turn from three base lists, and choose the right one each time a piece turns.
focus: ['src/pieces.js', 'src/kicks.js', 'src/game.js']
parts:
  - { title: "Remember the facing", file: src/pieces.js, symbol: createPiece }
  - { title: "Reflect the offsets", file: src/kicks.js, symbol: negateKicks }
  - { title: "Build both tables", file: src/kicks.js, symbol: MAIN_TABLE }
  - { title: "Pick the right list", file: src/kicks.js, symbol: kicksFor }
  - { title: "Apply the chosen turn", file: src/game.js, symbol: tryRotate }
readonly: ['src/config.js', 'src/random.js', 'preview.js']
preview: preview.js
needs: [m03/l7b-kick-tables, m03/l7-kicks]
---

This is the drill where your game learns its best tricks. Your `findKick` from the last step doesn't change by a single character. What changes is the list it's handed: one chosen for **this piece** making **this turn**.

```viz-flow
{
  colWidth: 195,
  rowHeight: 100,
  nodes: [
    { id: 'turn', label: 'tryRotate', sub: 'works out the new facing', col: 0, row: 0, color: '#5aa9e6' },
    { id: 'for', label: 'kicksFor', sub: 'which list for this turn?', col: 1, row: 0, color: '#b388eb' },
    { id: 'tables', label: 'MAIN_TABLE, LONG_TABLE', sub: 'eight lists each', col: 1, row: 1, color: '#f7d06b' },
    { id: 'find', label: 'findKick', sub: 'unchanged', col: 2, row: 0, color: '#f2a65a' },
  ],
  edges: [
    { from: 'turn', to: 'for', label: 'piece, new facing' },
    { from: 'tables', to: 'for', label: "'0>1' …" },
    { from: 'for', to: 'find', label: 'five kicks' },
  ],
  steps: [
    { focus: ['turn'], caption: '**1.** Pieces get a `rotation`. `tryRotate` works out the facing a turn leads to.' },
    { focus: ['tables'], caption: '**2.** Two small functions, `negateKicks` and `mirrorKicks`, build two tables of eight lists from the three base lists in `src/config.js`.' },
    { focus: ['tables>for', 'for'], caption: '**3.** `kicksFor(piece, to)` picks the list: none for the square, the long table for the long piece, the main table for the rest.' },
    { focus: ['turn>for', 'for>find', 'find'], caption: '**4.** `tryRotate` hands that list to `findKick`, in place of your old `KICKS`.' },
  ],
}
```

The preview is a small lab for turns. Its buttons set up one trick each, with gravity switched off so you can turn the piece back and forth. Under the well it shows the piece's facing, and for each turn the kick it took and which try that was. Start with **Triple twist** and press **Z**.

`src/config.js` has three new values, the base lists: `KICKS_MAIN`, `KICKS_LONG_A` and `KICKS_LONG_B`.

## Your task

### 1. A facing on every piece, in `src/pieces.js`

`createPiece` gives each new piece one more field.

| Field | Starts as | Meaning |
| --- | --- | --- |
| `rotation` | `0` | Which way the piece faces: `0` as it starts, then `1`, `2`, `3` going clockwise |

### 2. `negateKicks(kicks)` and `mirrorKicks(kicks)` in `src/kicks.js`

Add both and export them. Each returns a **new** list, the same length and in the same order, and changes nothing it was given.

| Function | Each `[dRow, dCol]` becomes |
| --- | --- |
| `negateKicks` | `[-dRow, -dCol]` |
| `mirrorKicks` | `[dRow, -dCol]` |

```js
negateKicks([[0, 0], [0, -1], [2, -1]]); // [[0, 0], [0, 1], [-2, 1]]
mirrorKicks([[0, 0], [0, -1], [2, -1]]); // [[0, 0], [0, 1], [2, 1]]
```

### 3. `MAIN_TABLE` and `LONG_TABLE` in `src/kicks.js`

Export two objects. Each has eight keys, one for each turn, written `'from>to'`. Each value is a list of kicks.

`MAIN_TABLE`, for T, S, Z, J and L. Write A for `KICKS_MAIN`:

| Key | List | Key | List |
| --- | --- | --- | --- |
| `'0>1'` | A | `'0>3'` | A, mirrored |
| `'2>1'` | A | `'2>3'` | A, mirrored |
| `'1>0'` | A, negated | `'3>0'` | A, mirrored, then negated |
| `'1>2'` | A, negated | `'3>2'` | A, mirrored, then negated |

`LONG_TABLE`, for the long piece. Write A for `KICKS_LONG_A` and B for `KICKS_LONG_B`:

| Key | List | Key | List |
| --- | --- | --- | --- |
| `'0>1'` | A | `'1>0'` | A, negated |
| `'1>2'` | B | `'2>1'` | B, negated |
| `'2>3'` | A, negated | `'3>2'` | A |
| `'3>0'` | B, negated | `'0>3'` | B |

### 4. `kicksFor(piece, to)` in `src/kicks.js`

Add it and export it. `to` is the facing the piece is turning to. It returns the list of kicks to try.

| The piece's `type` | Returns |
| --- | --- |
| `'O'` | `[[0, 0]]`: the square never moves when it turns |
| `'I'` | The list in `LONG_TABLE` for the turn from `piece.rotation` to `to` |
| Anything else | The list in `MAIN_TABLE` for that turn |

### 5. `tryRotate` uses a facing and a chosen list, in `src/game.js`

| Step | Details |
| --- | --- |
| The new facing | `(game.piece.rotation + direction + 4) % 4` |
| The turned piece | As now, and with `rotation` set to the new facing |
| The kicks to search | `kicksFor(game.piece, to)`, in place of `KICKS` |
| A turn that fits nowhere | Changes nothing, the facing included, and returns `false` |

Your own `KICKS` list isn't used any more. Leave it in the file: it's the list that taught you how the search works.

## Try it in play

In **Lab**, click **Triple twist** then press **Z**. Rewind to the setup. Remove the overhang with a click and repeat Z. Compare the winning kick numbers. This tiny difference is going to matter when you teach the CPU to spin.

**Follow a single turn.** In **Lab**, choose **New game**, open **Inspect → Try a move** and select **Turn the piece**. For a new T at row 0, column 3, predict whether it can turn clockwise in the open. **Trace move** and **Pin run**. Close Trace, add one square at `grid[2][4]` on the copy and trace again. Did the final column change? Use **Home** and **Next position** under the Board to follow the trials. **Close-up** helps you find the contact point.

## Hints

### Where does the facing go?
Open `src/pieces.js`. Which function builds a piece object, and what's one more line in it?

### The two transforms
Which array method makes a new list by doing something to every item? Each item is a pair. You unpacked `[dRow, dCol]` in `findKick`'s loop: the same square brackets work in the parameter of the function you hand to `map`.

### Mirrored, then negated
You have two functions that each take a list and return a list. What do you get if you hand the result of one to the other?

### Writing the tables
An object's keys can be any text if you put them in quotes: `{ '0>1': something }`. Eight keys, each with a list. The brief's tables are the code, almost word for word.

### Building the key in kicksFor
The lesson made the text `'0>1'` from two numbers with a template string. Which two numbers do you have in `kicksFor`?

### kicksFor returns undefined
Print the key you're looking up. Is it one of the eight? What is `piece.rotation` if the piece was made before you added the field?

### The new facing
The lesson's line handles both directions. Why does it add 4 before taking the remainder? Try `direction` of `-1` from facing `0`, with and without it.

### The facing changes when the turn is refused
Where do you set the new `rotation`: on the candidate, or on the real piece? What happens to a candidate that fits nowhere?

### A turn in open space moves the piece
What's the first entry of every list? If one of your tables starts with something else, which transform did it go through, and what does that transform do to `[0, 0]`?
