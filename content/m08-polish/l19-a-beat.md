---
title: 'A beat when rows clear'
minutes: 10
---

Clear four rows at once in your game. It's the best thing a player can do, and what do they see? Nothing. In the same instant the piece locks, the rows are gone, the stack has dropped, and the next piece is already falling. The big moment has no moment.

Games fix this with a **beat**: a quarter of a second in which the full rows flash, and nothing else happens. It costs almost no time, and it's the difference between a clear the player notices and one they feel.

## What the beat is

| During the beat | What happens |
| --- | --- |
| The full rows | Still on screen, flashing |
| The piece that just locked | Part of the well already |
| The next piece | Not here yet |
| Gravity, moves, turns | Nothing: there's no piece to move |
| Afterwards | The rows go, the score goes up, the next piece arrives |

That's a **state**. Your game has four of them, and this is a fifth:

```viz-flow
{
  colWidth: 200,
  rowHeight: 110,
  nodes: [
    { id: 'playing', label: 'Playing', sub: 'a piece is in play', col: 0, row: 0, color: '#7bd389' },
    { id: 'clearing', label: 'Clearing', sub: 'the beat', col: 1, row: 0, color: '#f7d06b' },
    { id: 'next', label: 'Playing', sub: 'the next piece', col: 2, row: 0, color: '#7bd389' },
  ],
  edges: [
    { from: 'playing', to: 'clearing', label: 'a landing fills rows' },
    { from: 'clearing', to: 'next', label: 'the beat is over' },
    { from: 'playing', to: 'next', label: 'a landing fills nothing', dashed: true },
  ],
  steps: [
    { focus: ['playing'], caption: 'A piece lands and is locked into the well.' },
    { focus: ['playing>next', 'next'], caption: 'If it filled **no** rows, nothing changes from now: the rest of the landing happens at once.' },
    { focus: ['playing>clearing', 'clearing'], caption: 'If it filled rows, the game goes into the **clearing** state, and a timer starts from 0.' },
    { focus: ['clearing>next', 'next'], caption: 'When the timer reaches the beat\'s length, the rows are removed, scored, and the next piece comes into play.' },
  ],
}
```

## A landing in two halves

Until now, `landPiece` has done everything in one go. The beat cuts it in two, with time passing in between:

| First half: at the moment of landing | Second half: after the beat |
| --- | --- |
| Decide whether it was a spin | Remove the full rows |
| Lock the piece into the grid | Count lines, score, combo |
| **Find** the full rows | Level and speed |
| | Bring on the next piece |

The first half needs something new. It has to know **which** rows are full without removing them, because they have to stay on screen for the beat. That's a small function of its own:

```js
fullRows(grid); // [18, 19]: the indexes of the full rows. [] if there are none
```

You already know how to tell that a row is full. This time you collect its index instead of cutting the row out.

```quiz
Q: Why can't the first half just call `clearRows`, as `landPiece` does now?
- [ ] Because `clearRows` is too slow
- [x] Because `clearRows` removes the rows at once, and they need to stay on screen for the beat
- [ ] Because `clearRows` doesn't know which piece landed
> The whole point of the beat is that the player sees the full rows. Finding them and removing them have to become two separate steps, a quarter of a second apart.
```

Take the last millisecond apart. Start with 100 points at level 1 and no combo. The outline marks the rows saved for the flash.

```viz beat
{}
```

## Carrying things across the gap

The two halves run in different calls to `update`, many frames apart. Anything the second half needs has to be **stored** in between. Local variables won't do: they're gone when the function returns.

What does the second half need?

| It needs | Why |
| --- | --- |
| Which rows are flashing | To draw them |
| How long the beat has lasted | To know when it's over |
| Whether the landing was a spin | It was decided **before** the lock, and the bonus is paid **after** the clear |

One object holds all three, and it doubles as the flag for the state:

```js
game.clearing = { rows, timer: 0, spin }; // the beat has started
game.clearing = null;                     // no beat
```

When `game.clearing` is `null` there is no beat. When it's an object, the game is in the clearing state, and everything about the beat is in one place. `gameState` gets one more check, after "paused" and before "playing".

Three frames straddle the deadline. Guess how late the last frame arrives.

```js trace
let clearing = { rows: [17, 19], timer: 0 };
for (const dt of [120, 100, 65]) {
  clearing.timer += dt;
  if (clearing.timer >= 250) {
    console.log(clearing.rows, clearing.timer - 250);
    clearing = null;
    break;
  }
}
```

There is a design choice hiding in that extra time. Do players have to wait for the flash before regaining control? Once the basic version is working you'll revisit this exact moment in [Game feel studio](/learn/m17/l1-keep-the-colours).

## The cost of a new state

Here's the part of adding a state that people forget. A new state isn't finished when you've written its own code. You have to visit **everyone who asks what state the game is in**, and decide what they should do about the new answer.

In your game, three places ask:

| Who asks | What it did for "not playing" | What it should do for "clearing" |
| --- | --- | --- |
| `update` | Return at once | Run the beat's timer. Time **does** pass here |
| `handleKey` | Turn the key away | The same: there's no piece to move. Nothing to change |
| `drawOverlay` | Draw a veil and a message | **Nothing.** The player should see the flash, not a veil |

Two of the three need a change, and the third is right by accident. That's typical. It's also the reason for keeping the question in one function: you can search your code for `gameState` and know you've found everyone.

```quiz
Q: After adding the clearing state, a learner's game goes dark for a quarter of a second on every clear. Which of the three places did they forget?
- [ ] `update`
- [ ] `handleKey`
- [x] `drawOverlay`
> Their overlay still draws the veil for any state that isn't "playing". Clearing isn't playing, so the veil appears. The overlay should only draw for states that have a message.
```

## Drawing the flash

The flash is painted on top of the well: a bright bar across each full row. Fading it out over the beat looks far better than switching it off, and you have both tools already.

`globalAlpha`, from the ghost, makes paint see-through. And the beat's own timer tells you how far through you are:

```js
const progress = game.clearing.timer / game.clearDelay; // 0 at the start, 1 at the end
ctx.globalAlpha = 1 - progress;                         // solid at first, gone by the end
```

A value that runs from 0 to 1 over the length of something is the starting point for almost every animation you'll ever write. Here it drives a fade. It could as easily drive a size, a position or a colour.

And, as with the ghost: put `globalAlpha` back to `1` when you've finished.

```quiz
Q: The beat lasts 250 ms and its timer stands at 100 ms. With `globalAlpha = 1 - progress`, how solid is the flash?
- [ ] 0.4
- [x] 0.6
- [ ] 1
> Progress is `100 / 250 = 0.4`, so the alpha is `1 - 0.4 = 0.6`. Less than half-way through the beat, the flash is still more than half solid.
```

Next you'll write `fullRows`, split the landing in two, add the fifth state, and draw the flash.
