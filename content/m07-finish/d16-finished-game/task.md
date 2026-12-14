---
title: 'Drill: the finished game'
kind: forge
workspace: blockfall
env: node
summary: Give the game a title, a pause and a restart, draw an overlay that says which state it's in, and finish.
focus: ['src/game.js', 'src/render.js', 'src/input.js']
parts:
  - { title: "Start on the title", file: src/game.js, symbol: createGame }
  - { title: "Name the state", file: src/game.js, symbol: gameState }
  - { title: "Start a new game", file: src/game.js, symbol: startGame }
  - { title: "Pause and resume", file: src/game.js, symbol: togglePause }
  - { title: "Gate the clock", file: src/game.js, symbol: update }
  - { title: "Gate the controls", file: src/input.js, symbol: handleKey }
  - { title: "Draw the overlay", file: src/render.js, symbol: drawOverlay }
readonly: ['src/config.js', 'src/random.js', 'src/panel.js', 'preview.js']
preview: preview.js
needs: [m07/l16-game-states, m07/l15-levels]
---

Give your game a beginning, a pause and a way to start again. Draw an overlay that tells the player what they can do next.

Before you start, open `preview.js`. It's different from the ones before: it's short, and it **is** the game. Everything it calls is yours, apart from the side panel, which now lives in `src/panel.js` for you to read.

```viz-flow
{
  colWidth: 190,
  rowHeight: 110,
  nodes: [
    { id: 'title', label: "'title'", sub: 'not started', col: 0, row: 0, color: 'neutral' },
    { id: 'playing', label: "'playing'", sub: 'update runs', col: 1, row: 0, color: '#7bd389' },
    { id: 'paused', label: "'paused'", sub: 'frozen', col: 1, row: 1, color: '#f2a65a' },
    { id: 'over', label: "'over'", sub: 'no room at the top', col: 2, row: 0, color: '#f06c9b' },
  ],
  edges: [
    { from: 'title', to: 'playing', label: 'startGame' },
    { from: 'playing', to: 'paused', label: 'togglePause' },
    { from: 'paused', to: 'playing', label: 'togglePause', dashed: true },
    { from: 'playing', to: 'over', label: 'you have this' },
    { from: 'over', to: 'playing', label: 'startGame', dashed: true },
  ],
  steps: [
    { focus: ['title', 'playing', 'paused', 'over'], caption: '**1.** `gameState(game)` names the state, from three flags.' },
    { focus: ['title>playing', 'over>playing'], caption: '**2.** `startGame(game)` starts from the title, or starts afresh after the end.' },
    { focus: ['playing>paused', 'paused>playing'], caption: '**3.** `togglePause(game)` pauses and resumes.' },
    { focus: ['playing'], caption: '**4.** `update` and `handleKey` only let the game move while it is `\'playing\'`. Then `drawOverlay` says the rest on screen.' },
  ],
}
```

`src/config.js` has three new values: `VEIL`, `TEXT_COLOR` and `MESSAGES`.

## Your task

### 1. Two new fields in `createGame`, in `src/game.js`

| Field | Starts as | Meaning |
| --- | --- | --- |
| `started` | `false` | `true` once the player has started the game |
| `paused` | `false` | `true` while the game is paused |

### 2. `gameState(game)` in `src/game.js`

Add it and export it. It returns one of four strings, checking in this order:

| If… | It returns |
| --- | --- |
| `game.over` is `true` | `'over'` |
| otherwise, `game.started` is `false` | `'title'` |
| otherwise, `game.paused` is `true` | `'paused'` |
| otherwise | `'playing'` |

### 3. `startGame(game)` in `src/game.js`

Add it and export it.

| The state is… | What happens |
| --- | --- |
| `'title'` | `game.started` becomes `true` |
| `'over'` | The **same** game object is refilled with a fresh game, keeping its `random`, and is then started. `Object.assign(game, createGame(game.random))` does the refill |
| `'playing'` or `'paused'` | Nothing |

### 4. `togglePause(game)` in `src/game.js`

Add it and export it.

| The state is… | What happens |
| --- | --- |
| `'playing'` | `game.paused` becomes `true` |
| `'paused'` | `game.paused` becomes `false` |
| `'title'` or `'over'` | Nothing |

### 5. `update` only runs while playing

Its first line checks the game is over. Change that check: `update` does nothing at all unless the state is `'playing'`.

### 6. Three keys and a gate in `handleKey`, in `src/input.js`

| `key` | Asks for | Works in |
| --- | --- | --- |
| `'Enter'` | `startGame` | Any state |
| `'p'` | `togglePause` | Any state |
| `'Escape'` | `togglePause` | Any state |
| Every other key | What it did before | Only while the state is `'playing'` |

`releaseKey` stays as it is: a key let go during a pause should still be let go.

### 7. `drawOverlay(ctx, game)` in `src/render.js`

Add it and export it.

| The state is… | It draws |
| --- | --- |
| `'playing'` | Nothing at all |
| Anything else | A rectangle over the whole well, filled with `VEIL`. Then the text `MESSAGES[state]`, in `TEXT_COLOR`, centred in the well |

"Centred" means `ctx.textAlign = 'center'`, with the text at x = half the well's width and y = half its height. A good font to set first is `'600 22px system-ui, sans-serif'`.

## Try it in play

In **Lab**, start a game and hold right. Pause and release right while paused. Resume. The piece should stay put horizontally. This checks the one input your gate must still accept during a pause.

## Hints

### The order in gameState
The brief's table is already the function: four cases, checked top to bottom, each one returning as soon as it's true. What does an `if` with a `return` inside give you for free on the next line?

### Refilling the game
Why not `game = createGame()` inside `startGame`? Who else is holding the game object, and would they see the new one?

### After a restart the game sits on the title
`createGame` makes a game that hasn't started. What does `startGame` still have to do after refilling it?

### Pausing a game that's over
`togglePause` should ask `gameState` and act on two of the four answers. What happens for the other two if you simply don't mention them?

### The game still runs on the title screen
What's the first line of `update`? It used to ask one question about one flag. Which function answers the bigger question now?

### Keys still move the piece while paused
Where in `handleKey` could a single line stop every key below it? Which keys have to be handled **above** that line?

### Nothing is drawn, or it's drawn all the time
`drawOverlay` starts by asking for the state. For which one answer does it return straight away?

### Which text?
`MESSAGES` is an object with a key for each state that has a message. How do you look up a value when the key is in a variable?

### My text starts in the middle and runs off to the right
By default, x is where the text **starts**. Which setting makes x the middle of the text?
