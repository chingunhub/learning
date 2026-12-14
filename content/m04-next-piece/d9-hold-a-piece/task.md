---
title: 'Drill: hold a piece'
kind: forge
workspace: blockfall
env: node
summary: Add a pocket for one piece, the once-per-piece rule, and a key to use it.
focus: ['src/game.js', 'src/input.js']
parts:
  - { title: "Set up hold", file: src/game.js, symbol: createGame }
  - { title: "Store or swap", file: src/game.js, symbol: holdPiece }
  - { title: "Allow the next hold", file: src/game.js, symbol: landPiece }
  - { title: "Bind the hold keys", file: src/input.js, symbol: handleKey }
readonly: ['src/config.js', 'src/random.js', 'preview.js']
preview: preview.js
needs: [m04/l9-hold, m04/l8-bag-and-queue]
---

A short one. You'll give your game a pocket that holds one piece, a function that swaps with it, and a rule that stops the player swapping for ever.

Everything happens in files you already have: `src/game.js` and `src/input.js`.

```viz-grid
{
  title: 'Hold, in play, next',
  size: 24,
  rows: ['......SS...IIII', '.....SS........', '...............'],
  steps: [
    { caption: 'The pocket is **empty**. An S is in play and the long piece is next.', rows: ['......SS...IIII', '.....SS........', '...............'] },
    { caption: '`holdPiece`: the S goes into the pocket. The pocket was empty, so the next piece comes from the **queue**.', rows: ['.SS..IIII...T..', 'SS.........TTT.', '...............'] },
    { caption: '`holdPiece` again, straight away: **refused**. One hold per piece.', rows: ['.SS..IIII...T..', 'SS.........TTT.', '...............'] },
    { caption: 'The long piece lands, the T comes into play, and holding is allowed again.', rows: ['.SS...T....OO..', 'SS...TTT...OO..', '...............'] },
    { caption: '`holdPiece`: the pocket has an S, so the two **swap**. The queue doesn\'t move.', rows: ['.T....SS...OO..', 'TTT..SS....OO..', '...............'] },
  ],
}
```

The preview's side panel now has a hold box above the queue. The held piece is drawn dim while holding is switched off.

## Your task

### 1. Two new fields in `createGame`, in `src/game.js`

| Field | Starts as | Meaning |
| --- | --- | --- |
| `hold` | `null` | The **letter** of the piece in the pocket, such as `'S'`. `null` when it's empty |
| `canHold` | `true` | Whether a hold is allowed right now |

### 2. `holdPiece(game)` in `src/game.js`

Add it and export it.

| Situation | What happens | Returns |
| --- | --- | --- |
| `game.canHold` is `false`, or the game is over | Nothing changes | `false` |
| The pocket is empty | The piece's letter goes into `game.hold`. The new piece in play is the next one from the queue | `true` |
| The pocket has a letter | The piece's letter goes into `game.hold`. The new piece in play is a fresh piece of the letter that was there. The queue is untouched | `true` |

After a hold that happened:

| Rule | Details |
| --- | --- |
| The new piece in play | A brand new piece from `createPiece`: at the top, unturned |
| `game.canHold` | `false` |
| The new piece has no room where it starts | `game.over` becomes `true`, the same as after a landing |

### 3. Landing switches hold back on, in `landPiece`

After a piece has landed and the next one is in play, `game.canHold` is `true` again.

### 4. Two more keys in `handleKey`, in `src/input.js`

| `key` | Asks for |
| --- | --- |
| `'c'` | A hold |
| `'Shift'` | A hold |

## Try it in play

Try **C**, **C** without landing. A second request must keep the same queue. Play one piece and hold again. This time the letters should swap without taking another from the queue.

## Hints

### What goes in the pocket?
The lesson compared storing the piece with storing something smaller. Which one makes it impossible for a held piece to come back turned?

### The swap loses a letter
You need to put the piece's letter into `game.hold`, and you need the letter that was in `game.hold` to make the new piece. If you write the first one straight away, where has the old letter gone? What could you do before overwriting it?

### Which piece comes into play?
There are two cases, and they differ only in where the letter comes from. What tells you which case you're in?

### The first check
What are the two reasons to refuse a hold? Where in the function should you look at them, and what do you return?

### The held piece comes back sideways, or half-way down
How is the new piece being made? Is it `createPiece` with a letter, or an old piece object being put back?

### I can hold again and again
Where is `canHold` switched off? And where is it switched back on: only after a landing, or somewhere else as well?

### Game over after a hold
`landPiece` already checks whether a new piece fits. A hold brings a new piece into play too. Would a small function of your own, used in both places, save you writing the check twice?
