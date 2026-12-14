---
title: 'Lock delay'
minutes: 12
---

Open your game and imagine gravity ten times faster. A piece touches the stack and, within a blink, the next gravity tick locks it. You'd never get it into the gap one column over. At high speed your game isn't hard, it's unplayable.

Every modern falling-block game solves this the same way: a piece that has landed **waits a moment** before it locks. That wait is called **lock delay**, and it's what makes fast play possible.

## Two clocks, two jobs

Right now one clock does everything. The drop timer moves the piece down, and when a drop is refused, the same tick locks it.

Lock delay splits that into two clocks that take turns:

| The piece is… | Which clock runs | What it does when it's full |
| --- | --- | --- |
| **Falling**: there's room below | The drop timer | Moves the piece down a row |
| **Resting**: something is right below | The lock timer | Locks the piece |

"Resting" is something you can already work out. It's a drop distance of `0`.

```viz-flow
{
  colWidth: 210,
  rowHeight: 110,
  nodes: [
    { id: 'fall', label: 'Falling', sub: 'the drop timer runs', col: 0, row: 0, color: '#5aa9e6' },
    { id: 'rest', label: 'Resting', sub: 'the lock timer runs', col: 1, row: 0, color: '#f2a65a' },
    { id: 'lock', label: 'Locked', sub: 'next piece', col: 2, row: 0, color: '#7bd389' },
  ],
  edges: [
    { from: 'fall', to: 'rest', label: 'touches down' },
    { from: 'rest', to: 'fall', label: 'slides off an edge', dashed: true },
    { from: 'rest', to: 'lock', label: 'the wait runs out' },
  ],
  steps: [
    { focus: ['fall'], caption: '**Falling.** Gravity works as it always has: save up time, pay for drops.' },
    { focus: ['fall>rest', 'rest'], caption: 'The piece **touches down**. Gravity has nothing to do now. The lock timer starts counting from 0.' },
    { focus: ['rest>lock', 'lock'], caption: 'If the lock timer reaches the lock delay, half a second by default, the piece **locks**.' },
    { focus: ['rest>fall', 'fall'], caption: 'If the player slides it off an edge first, it\'s **falling** again. The lock timer goes back to 0 and waits for the next touchdown.' },
  ],
}
```

A set of situations like this, with rules for moving between them, is called a **state machine**. Yours has two states that matter, and one question decides which you're in. You don't even need to store the state: ask "is it resting?" at the start of every `update`.

```quiz
Q: A piece is resting and its lock timer has reached 300 of 500 ms. The player slides it sideways off a ledge, into open air. What should the lock timer be on the next update?
- [ ] 300: it carries on from where it was
- [x] 0: the piece is falling, so the wait starts again when it next touches down
- [ ] 500: it locks in the air
> The lock timer only means something while the piece is resting. A falling piece has no wait to remember.
```

## Moving buys time

Half a second isn't long. So there's a second rule, and it's the one that makes the game feel generous: **a successful move or turn while resting starts the wait again**.

Slide the piece one column over: the lock timer goes back to 0. Turn it: back to 0 again. As long as the player keeps doing something useful, the piece stays alive.

You've already got the perfect place to do that. Every move goes through `tryMove`, and every turn through `tryRotate`. Both know whether they succeeded.

## And the catch

Can you see the problem with that rule on its own? A player could keep a piece alive **for ever** by wiggling it left and right. With the up-kicks in your kick table, they could even climb.

So the reset has a budget. Each piece gets a fixed number of them, fifteen by default, and the game counts:

| Moment | Lock timer | Resets used |
| --- | --- | --- |
| A new piece comes into play | `0` | `0` |
| A successful move or turn, while the lock timer is running, with budget left | Back to `0` | One more |
| A successful move or turn, budget spent | Keeps running | No change |
| A move or turn that's refused | Keeps running | No change |

Once the budget is gone, the piece can still move. It just can't buy any more time: the lock timer runs out, and it locks wherever it is.

```quiz
Q: A piece has used all 15 of its resets. It's resting, with the lock timer at 200 of 500 ms. The player moves it one column left, and the move works. What happens?
- [ ] The move is refused, because the budget is spent
- [x] The piece moves, and the lock timer stays at 200
- [ ] The piece locks at once
> The budget limits how often the wait restarts, not whether the piece may move. It slides over, and locks 300 ms later unless it falls off something first.
```

You have 100 ms left. First spend it without moving. Then reset, move one column to the right and spend the same 100 ms again. Follow the two timers until the square lands on the lower floor.

```viz lock
```

Shrink the budget to three and start near the limit. The last three attempts all happen while the lock timer is running. How many pay for a restart?

```js trace
const limit = 3;
let spent = 2;
for (const legal of [false, true, true]) {
  const allowed = legal && spent < limit;
  if (allowed) spent++;
  console.log(legal, allowed, spent);
}
```

Now move the increment above the condition. Which attempt just spent a reset it never used?

## What changes in `update`

Here is the shape of it, in words. The first thing `update` does, once it knows the game isn't over, is ask which state the piece is in.

```js
if (/* the piece is resting */) {
  // The lock clock: add dt. Full? Land the piece.
  // Gravity has nothing to do: its timer goes back to 0.
} else {
  // The lock clock goes back to 0.
  // Gravity, as before. A refused drop no longer lands the piece:
  // it only means the piece has touched down, and the loop can stop.
}
```

Notice what's gone: a refused drop used to call `landPiece`. Now landing has exactly two causes, the lock timer filling up, and a hard drop.

| Who lands a piece | Before | Now |
| --- | --- | --- |
| A refused gravity drop | Yes | No |
| The lock timer | (didn't exist) | Yes |
| A hard drop | Yes | Yes, at once: no waiting |

## Timings are game data

Like the drop interval, the lock delay is a number that the game might want to change, and the preview certainly does. So it lives on the game object, set from `config.js` when the game is made:

```js
lockDelay: LOCK_DELAY, // milliseconds a resting piece waits before it locks
```

`update` reads `game.lockDelay`, never the constant directly. You did the same with `game.dropInterval` in step 3, and for the same reason.

```quiz
Q: With lock delay in place, the player hard-drops a piece. How long does it wait before locking?
- [x] Not at all. A hard drop is the player saying "lock it there, now"
- [ ] The full lock delay
- [ ] Half the lock delay
> The wait exists to give the player time to adjust. A hard drop says they're done adjusting.
```

Next you'll add the lock clock and the reset budget. The preview shows the lock timer filling up, and has buttons to turn gravity up until you can feel why this matters.
