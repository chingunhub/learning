---
title: 'Game states, and the finished game'
minutes: 13
---

Open your game and it's already running. There's no way to stop for a moment, and when the stack reaches the top the only way on is a button that belongs to the preview, not to you.

Your game assumes a player is always at the controls. Give it a beginning, a pause and an end. Then you'll see how a short file connects everything you've written.

## Four states

At any moment, your game is in exactly one of these:

| State | What the player sees | What's allowed |
| --- | --- | --- |
| **Title** | The well, waiting | Start |
| **Playing** | The game | Everything |
| **Paused** | The game, frozen | Resume |
| **Over** | The final stack | Start again |

And there are only a few ways to get from one to another:

```viz-flow
{
  colWidth: 190,
  rowHeight: 110,
  nodes: [
    { id: 'title', label: 'Title', sub: 'not started yet', col: 0, row: 0, color: 'neutral' },
    { id: 'playing', label: 'Playing', sub: 'update runs', col: 1, row: 0, color: '#7bd389' },
    { id: 'paused', label: 'Paused', sub: 'frozen', col: 1, row: 1, color: '#f2a65a' },
    { id: 'over', label: 'Over', sub: 'the stack reached the top', col: 2, row: 0, color: '#f06c9b' },
  ],
  edges: [
    { from: 'title', to: 'playing', label: 'Enter' },
    { from: 'playing', to: 'paused', label: 'P' },
    { from: 'paused', to: 'playing', label: 'P', dashed: true },
    { from: 'playing', to: 'over', label: 'no room' },
    { from: 'over', to: 'playing', label: 'Enter', dashed: true },
  ],
  steps: [
    { focus: ['title'], caption: 'A new game starts on the **title**. Nothing moves.' },
    { focus: ['title>playing', 'playing'], caption: '**Enter** starts it. This is the only state in which time passes and pieces move.' },
    { focus: ['playing>paused', 'paused', 'paused>playing'], caption: '**P** pauses, and **P** again resumes. Nothing about the game changes in between.' },
    { focus: ['playing>over', 'over'], caption: 'When a new piece has no room, the game is **over**. You wrote that in step 5.' },
    { focus: ['over>playing', 'playing'], caption: '**Enter** on a finished game starts a fresh one.' },
  ],
}
```

This is a **state machine**, like falling and resting in step 12. Look at what the picture rules out: you can't pause a game that's over, and you can't go from the title straight to paused. If there's no arrow, it can't happen.

## Naming the state

How should the game remember which state it's in? If you were starting today, you might store one word: `'title'`, `'playing'`, `'paused'` or `'over'`.

You're not starting today. Your game has had `game.over` since step 5, and a dozen places read it. Replacing it would mean touching all of them for no change in behaviour. So you'll do what people do in real projects: keep what works, add the least you can, and put **one function** in front of it.

Two more flags are enough:

| Flag | Starts as | Becomes `true` when |
| --- | --- | --- |
| `game.started` | `false` | The player starts the game |
| `game.paused` | `false` | The player pauses |
| `game.over` | `false` | A new piece has no room (you have this) |

Three yes-or-no flags can be set in eight different ways, and only four of them mean anything. What's "paused and over"? To keep that question from ever reaching the rest of your code, one function turns the flags into a name, checking them in a fixed order:

| Check, in this order | The state is |
| --- | --- |
| Is it over? | `'over'` |
| If not: has it not started? | `'title'` |
| If not: is it paused? | `'paused'` |
| Otherwise | `'playing'` |

Everything else asks `gameState(game)` and never looks at the three flags itself. The order is the rule for the odd combinations: a game that's somehow both over and paused is **over**.

```quiz
Q: A game has `started: true`, `paused: true` and `over: true`. What does `gameState` return?
- [x] `'over'`: it's the first check
- [ ] `'paused'`: it was set most recently
- [ ] It's an error: that combination is impossible
> The checks run in a fixed order and stop at the first that's true. Putting "over" first means nothing can hide the end of the game.
```

## One gate, at the door

With a state to ask about, where do you enforce it? Not in every function. `tryMove`, `tryRotate`, `holdPiece` and the rest stay exactly as they are. You guard the **two ways in**:

| Door | Rule |
| --- | --- |
| `update` | Does nothing unless the state is `'playing'`. No gravity, no lock timer, no key repeat |
| `handleKey` | **Enter** and **P** always get through. Every other key is ignored unless the state is `'playing'` |

That's all a pause is. The game object isn't copied or saved anywhere. Time simply stops being fed to it, and when it's fed again, it carries on from the same timers.

```quiz
Q: The game is paused with the drop timer at 380 of 500 ms. Ten minutes later the player resumes. When does the piece next drop?
- [ ] Straight away: ten minutes have passed
- [x] After another 120 ms of play
- [ ] After a full 500 ms: pausing resets the timer
> `update` did nothing while paused, so the timer still holds 380. This is the pay-off for step 3: the game only knows the time it's handed.
```

Try to make a piece slide when your finger is already off the key. Start with **Enter**. Then pause with right held, release it, resume, and advance one repeat tick. Repeat with the faulty gate switched on.

```viz gate
{}
```

## Starting again, in place

Starting a new game after one has ended sounds like `game = createGame()`. There's a catch: whoever is running the game, the loop and the key handlers, is holding on to the **old** object. Making a new one doesn't change what they're holding.

So a restart refills the same object:

Try a miniature restart. A keyboard handler has kept a reference called `controls`.

```js trace
let game = { score: 750, over: true };
const controls = game;
const fresh = { score: 0, over: false };
Object.assign(game, fresh);
console.log(controls.score, controls === game);
```

Change just the fourth line to `game = fresh;`. Which score does the handler see now? You'll use this same distinction when a connection has to survive a rematch.

`Object.assign(target, source)` copies every field of `source` onto `target`. The grid, the piece, the score, the timers: all overwritten with fresh ones, and `game` is still the same object everyone already has.

## Saying it on screen

The player needs to see the state. An **overlay** does it: a dark veil over the well, and a line of text. It's drawn **last**, on top of everything, and only when the game isn't being played.

The text for each state is a table again, like the points and the kicks:

```js
const MESSAGES = { title: 'Press Enter to start', paused: 'Paused', over: 'Game over' };

MESSAGES[state]; // the line to show
```

Two canvas calls you haven't used yet do the writing:

```js
ctx.textAlign = 'center';         // x is the middle of the text, not its left edge
ctx.fillText('Paused', 150, 300); // the text, and where to put it
```

## The whole game, in one short file

Here is the file that runs your finished game. Read it slowly. Every name in it is something you wrote.

```js
const game = createGame();

startLoop((dt) => {
  update(game, dt);                         // steps 3, 12, 13

  drawGrid(ctx, game.grid);                 // step 1
  drawGhost(ctx, game.grid, game.piece);    // step 11
  drawPiece(ctx, game.piece);               // step 2
  drawOverlay(ctx, game);                   // this step
});

onKeyDown((key) => handleKey(game, key));   // steps 4, 6, 10, 11, 13
onKeyUp((key) => releaseKey(game, key));    // step 13
```

That's the game. One object holds everything it knows. Time and keys go in through two doors. Drawing reads the object and never changes it. Seventeen steps ago that sentence wouldn't have meant much; now you've built every part of it.

## What you built

| You wrote | It taught you |
| --- | --- |
| A grid, and a picture of it | Keep the data and the drawing apart |
| Pieces as matrices | Shapes are data, and position is separate from shape |
| A loop with delta time | Measure time, never count frames |
| `collides`, and everything through it | One question, asked in one place |
| Lock, clear, spawn | The order of events is part of the rules |
| Rotation and your own kicks | Rules as tables you can tune |
| A bag, a queue, a hold | Fair randomness, passed in from outside |
| Ghost, lock delay, key repeat | Feel is timing, and timing is yours to set |
| Score, combos, spins | A score tells the player what you want from them |
| Levels and states | Derive what you can, and gate at the door |

## Where to go from here

After this drill, play a round. When you lose, press restart. You've made a whole game.

Try holding left just before a piece lands. Keep it down as the next piece appears. Does the new piece start moving when you expect? Take a note. You'll have a reason to change that timing in the next chapter.

The rest of this course is optional. Six drills let you tune handling, turning, clears, rewards, the time between pieces and saved scores. Four more add landing events, floating pieces, a chain meter and sounds. You can replay your earlier builds from the course library to hear and feel the difference.

```quiz
Q: You want a locked piece to glow for 200 ms after it lands. Which pattern from this course would you reach for first?
- [x] A timer on the game that `update` adds `dt` to, with the glow ending when it's full
- [ ] `setTimeout`, to switch the glow off 200 ms later
- [ ] Counting 12 frames
> It's the drop timer, the lock timer and the repeat timer again. `setTimeout` would keep running while the game is paused, and counting frames ties the glow to the monitor.
```

For now, take care of the states, the overlay and two keys.

```checkpoint
Q: With ten lines per level, a double brings the count from 9 to 11. At which level should we price that double?
L: m07/l15-levels
- [x] Level 1
- [ ] Level 2
- [ ] One row at each level
> The player placed this piece under level one's conditions. The new level affects the next piece.
---
Q: The pause screen shows the well correctly. A key still changes the piece behind it. Which fix deals with the cause?
L: m07/l16-game-states
- [x] Check the game state where inputs enter
- [ ] Stop drawing the piece while paused
- [ ] Empty the score display on pause
> Covering the board changes what we see. Movement requests still need the same state check as time updates.
---
Q: On restart the drawing follows a new game, but the keyboard still controls the old one. What can keep both references working?
L: m07/l16-game-states
- [x] Copy fresh fields onto the object both clients hold
- [ ] Create a third game inside the keyboard handler
- [ ] Copy only the old game into the new one
> Every reference to the old object sees an in-place update. Reassigning a local variable only changes that variable.
```
