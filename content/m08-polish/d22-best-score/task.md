---
title: 'Drill: a best score that lasts'
kind: forge
workspace: blockfall
env: node
summary: Load a best game from the browser's storage without trusting it, save one without crashing, and record a result when a game ends.
focus: ['src/best.js']
parts:
  - { title: "Read an earlier result", file: src/best.js, symbol: loadBest }
  - { title: "Save a result", file: src/best.js, symbol: saveBest }
  - { title: "Keep the better run", file: src/best.js, symbol: recordResult }
readonly: ['src/config.js', 'src/random.js', 'src/panel.js', 'score-storage.js', 'preview.js']
preview: preview.js
needs: [m08/l22-remember-the-best, m08/l21-between-pieces]
---

One new file, `src/best.js`, and three small functions. None of them touches your game's rules: `src/game.js` stays exactly as it is.

```viz-flow
{
  colWidth: 200,
  rowHeight: 100,
  nodes: [
    { id: 'store', label: 'storage', sub: 'text, under one key', col: 0, row: 0, color: 'neutral' },
    { id: 'load', label: 'loadBest', sub: 'text in, a checked record out', col: 1, row: 0, color: '#5aa9e6' },
    { id: 'record', label: 'recordResult', sub: 'once, when a game ends', col: 2, row: 0, color: '#7bd389' },
    { id: 'save', label: 'saveBest', sub: 'a record in, text out', col: 1, row: 1, color: '#f2a65a' },
  ],
  edges: [
    { from: 'store', to: 'load', label: 'getItem' },
    { from: 'load', to: 'record', label: 'the best so far' },
    { from: 'record', to: 'save', label: 'if beaten' },
    { from: 'save', to: 'store', label: 'setItem' },
  ],
  steps: [
    { focus: ['store', 'store>load', 'load'], caption: '**1.** `loadBest(storage)` reads the stored text and gives back `{ score, lines }`. Whatever is wrong with what it finds, it gives back `{ score: 0, lines: 0 }` and never throws.' },
    { focus: ['save', 'save>store', 'store'], caption: '**2.** `saveBest(storage, best)` writes a record as JSON, and says whether the storage took it.' },
    { focus: ['load>record', 'record', 'record>save'], caption: '**3.** `recordResult(storage, game)` joins them: load, compare, and save if the game was better.' },
  ],
}
```

The preview reads your best game when it opens and shows it in the side panel. When a game ends it calls `recordResult` once. Play a game, restart the preview, and the best should still be there.

This drill has its own practice record. **Forget the best** clears that record. **Store garbage** replaces it with invalid JSON. Press **Store garbage**, then restart the preview. Your game should start with a best of zero. The finished game uses a separate record.

`src/config.js` has one new value: `BEST_KEY`, the name the record is kept under.

## Your task

In all three, `storage` is an object like the browser's `localStorage`, with `getItem(key)` and `setItem(key, text)`. Use the one you're given. Never write `localStorage` in `src/best.js`.

### 1. `loadBest(storage)`

It returns an object `{ score, lines }`, always, and it never throws.

| What `storage.getItem(BEST_KEY)` gives | `loadBest` returns |
| --- | --- |
| JSON for an object whose `score` and `lines` are both whole numbers, zero or more | `{ score, lines }` with those two values, and nothing else |
| `null` (nothing stored) | `{ score: 0, lines: 0 }` |
| Text that isn't JSON | `{ score: 0, lines: 0 }` |
| JSON of any other shape: a number, a list, `null`, an object with a field missing, negative, fractional or not a number | `{ score: 0, lines: 0 }` |
| An error (`getItem` itself throws) | `{ score: 0, lines: 0 }` |

The default is a new object every time.

### 2. `saveBest(storage, best)`

| Rule | Details |
| --- | --- |
| Stores | `JSON.stringify({ score: best.score, lines: best.lines })` under `BEST_KEY` |
| Returns | `true` if `setItem` worked, `false` if it threw |
| Never | Throws |

### 3. `recordResult(storage, game)`

Called once when a game ends. It returns `{ best, isNew }`.

| The game's score is… | Saved? | Returns |
| --- | --- | --- |
| Higher than the stored best's score | Yes: `{ score: game.score, lines: game.lines }` | `{ best: thatRecord, isNew: true }` |
| The same, or lower | No. `setItem` is not called | `{ best: theStoredBest, isNew: false }` |

If the storage refuses the save, the result still has `isNew: true`. The player beat their best, and the preview remembers it for the rest of the session.

```js
// Stored: {"score":900,"lines":11}
recordResult(storage, { score: 1500, lines: 17 }); // { best: { score: 1500, lines: 17 }, isNew: true }
recordResult(storage, { score: 1200, lines: 30 }); // { best: { score: 1500, lines: 17 }, isNew: false }
```

## Try it in play

Try **Auto finish** and **Quad**, then **End run**. That button simulates a top-out so you can test saving without filling the well. Restart the live preview. Repeat after **Store garbage**. **Lab** keeps a separate, temporary record while you rehearse.

## Hints

### Reading the stored text
`storage.getItem(BEST_KEY)` gives you text, or `null`. Which function turns JSON text back into data? What does it do when the text isn't JSON?

### Not crashing
Two things in `loadBest` can throw. What kind of block lets you run them and carry on if either one does? Where does the default get returned from, so that every failure ends up there?

### What does JSON.parse(null) give?
Try it in your head, or in the browser's console. It doesn't throw. So "nothing stored" has to be caught by your **shape** check, not by the `catch`.

### Checking the shape
You expect an object with two fields. What are all the things the parsed value could be instead? `typeof null` is `'object'`, so check for `null` by name. And `Number.isInteger` is false for `1.5`, for `NaN`, and for anything that isn't a number at all.

### Only the two fields
If the stored object has extra fields, should they come back? Build the record you return yourself, from the two values you checked.

### saveBest's two answers
Where does `return true` go, and where does `return false` go, so that a throwing `setItem` gives `false`?

### recordResult
You have a function that gets the best so far, and one that stores a new one. What's the comparison between them? And which record goes into the result in each of the two cases?

### The storage is written on every game
Is `saveBest` called before the comparison, or only when the game was better?
