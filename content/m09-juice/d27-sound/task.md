---
title: 'Drill: a few quiet sounds'
kind: forge
workspace: blockfall
env: node
summary: Choose one sound for each landing from the note the game leaves, add one for a broken chain, and play them unless the game is muted.
focus: ['src/sound.js']
parts:
  - { title: "Compose the cue", file: src/sound.js, symbol: soundsFor }
  - { title: "Play or mute the cue", file: src/sound.js, symbol: playEvents }
readonly: ['src/config.js', 'src/random.js', 'src/panel.js', 'src/audio.js', 'preview.js']
preview: preview.js
needs: [m09/l27-sound, m09/l24-what-happened]
---

A new file, `src/sound.js`, holds two functions. The first decides **which** sounds a landing makes. The second plays them.

Making the tone itself is done for you. `src/audio.js` is supplied and read-only: the preview calls its `createBeeper()` once and hands your code the `beep` function it returns. You call `beep` with one entry of the `SOUNDS` table from `src/config.js`:

```js
beep(SOUNDS.clear); // a short, soft tone
```

In the preview, press a key first (browsers stay silent until you do), then drop pieces. The **Quad**, **Spin** and **Easy clear** buttons set up the landings worth hearing. **M** turns the sound off and on.

## Your task

### 1. `soundsFor(landing)`

Takes one landing note and returns a list of sound names. The list always starts with **one** main sound: the first row of this table that fits.

| The landing… | Main sound |
| --- | --- |
| `perfect` is true | `'perfect'` |
| `spin` is not `'none'` | `'spin'` |
| `rows` is 4 | `'quad'` |
| `rows` is more than 0 | `'clear'` |
| anything else | `'lock'` |

Then, if `landing.broke` is 2 or more, add `'break'` to the end.

| Landing | Returns |
| --- | --- |
| A piece that lands and clears nothing | `['lock']` |
| A double | `['clear']` |
| A spin that clears nothing | `['spin']` |
| A four-row clear that empties the well | `['perfect']` |
| A single that ends a chain of 3 | `['clear', 'break']` |

### 2. `playEvents(beep, events, muted)`

`events` is the list the game hands over each frame. It may be empty, and it may hold notes whose `kind` is not `'landing'`.

| When | Do |
| --- | --- |
| `muted` is true | Play nothing, and return `0` |
| An event's `kind` is not `'landing'` | Skip it |
| For each landing | Call `beep(SOUNDS[name])` for each name from `soundsFor`, in order |

Return how many times `beep` was called.

## Try it in play

With **Auto finish** on, play two **Quads** and an **Easy clear**. Listen for the low break under the last clear. Compare **T triple** with **Perfect**. Use the live preview for sound. **Lab** stays silent when you scrub frames.

## Hints

### More than one sound for an ordinary landing
The table is read from the top, and only the **first** row that fits counts. Which statement stops looking once one condition is true?

### A perfect clear plays the quad sound
A four-row clear that empties the well fits two rows of the table. Which one comes first?

### A spin with no rows plays the lock sound
Does the spin row care about `rows` at all?

### The break sound never plays, or always does
What is `broke` for a landing that ended a chain of 1? That chain was never on show. From which number does it count?

### Muted, and still playing
Where is `muted` checked: before anything is played, or after?

### beep is called with a name
What does `beep` expect: the name `'clear'`, or the entry `SOUNDS['clear']`?

### It crashes on some events
Does every event have `spin` and `rows`? Which field tells you an event is a landing?
