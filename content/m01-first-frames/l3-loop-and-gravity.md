---
title: 'The game loop and gravity'
minutes: 14
---

So far nothing moves. Your code runs once, paints one picture, and stops. A game is different: it runs **forever**, a little at a time, many times a second. This lesson is about that heartbeat, and about making a piece fall at the same speed on every computer.

## A game is a loop

Every game, from the first arcade cabinets to today, does the same three things over and over:

```viz-flow
{
  colWidth: 200,
  rowHeight: 96,
  nodes: [
    { id: 'update', label: 'Update', sub: 'change the data', col: 0, row: 0, color: '#f2a65a' },
    { id: 'draw', label: 'Draw', sub: 'paint the data', col: 1, row: 0, color: '#7bd389' },
    { id: 'wait', label: 'Wait', sub: 'for the next frame', col: 2, row: 0, color: 'neutral' },
  ],
  edges: [
    { from: 'update', to: 'draw' },
    { from: 'draw', to: 'wait' },
    { from: 'wait', to: 'update', label: 'again', dashed: true },
  ],
  steps: [
    { focus: ['update'], caption: '**Update**: move the game forward a tiny bit. The piece drops, a key press is handled, a row clears. Only data changes.' },
    { focus: ['update>draw', 'draw'], caption: '**Draw**: paint the data as it is now. This is `drawGrid` and `drawPiece`, the code you already have.' },
    { focus: ['draw>wait', 'wait'], caption: '**Wait** until the screen is ready for a new picture. One trip round the loop is called a **frame**.' },
    { focus: ['wait>update', 'update'], caption: 'Then do it all again. At 60 frames a second, each trip has about 16 thousandths of a second.' },
  ],
}
```

## Asking the browser for a frame

You can't write this loop as `while (true)`. JavaScript in a page shares one thread with the page itself, so a loop that never ends would freeze the tab: no painting, no clicks, nothing.

You ask the browser to call you back when it's about to paint the screen:

```js
function frame(now) {
  // update, then draw

  requestAnimationFrame(frame); // ask for the next one
}

requestAnimationFrame(frame); // ask for the first one
```

Three things to know about `requestAnimationFrame`:

| Fact | What it means for you |
| --- | --- |
| It calls your function **once** | To keep going, every frame has to ask for the next one |
| It calls it **later**, not right away | The line after `requestAnimationFrame(frame)` runs first |
| It passes one argument: a **timestamp** | `now` is a number of milliseconds, counted from when the page loaded |

```quiz
Q: A game draws its first frame and then freezes, with no error. Which mistake fits best?
- [ ] `requestAnimationFrame` was called twice
- [x] `frame` never asks for the next frame
- [ ] The canvas wasn't cleared
> `requestAnimationFrame` books one call. If `frame` doesn't book another before it finishes, the loop ends after a single trip.
```

## Frames don't all take the same time

How often does the browser call you? As often as the screen repaints, and that depends on the screen:

| Screen | Frames per second | Time per frame |
| --- | --- | --- |
| Ordinary monitor or laptop | 60 | about 16.7 ms |
| Gaming monitor | 144 | about 6.9 ms |
| Busy or slow computer | fewer, and uneven | 20, 35, 50 ms… |
| Tab in the background | 0 | paused until you come back |

So "once per frame" is not a length of time. Here's what happens if you forget that:

```compare
--- ✘ One row per frame
function frame() {
  piece.row += 1;
  // 60 rows a second on one screen,
  // 144 rows a second on another.
}
--- ✔ One row per half second
function frame(now) {
  // Work out how much time has passed,
  // and move only when enough of it has.
}
```

A game whose speed depends on the monitor is broken. The fix is to measure **time**, not count frames.

## Delta time

The timestamp tells you when this frame is happening. Remember the last one, subtract, and you know how long the frame took. That difference is called **delta time**, or `dt`.

```js
let last = 0;

function frame(now) {
  const dt = now - last; // milliseconds since the previous frame
  last = now;
  // …
}
```

| Frame | `now` | `last` | `dt` |
| --- | --- | --- | --- |
| 2nd | 1016.7 | 1000.0 | 16.7 |
| 3rd | 1033.3 | 1016.7 | 16.6 |
| 4th | 1071.0 | 1033.3 | 37.7, a slow one |

> [!WARNING] The first frame has no "last"
> Look at `let last = 0` above. If the first frame arrives at `now = 1000`, then `dt` is 1000: a whole second that never happened, and the piece jumps two rows before the player sees anything. On the first frame there is no previous frame to measure from, so its `dt` should be **0**. You'll handle that in the drill.

## Saving up time

`dt` is small and uneven: 16.7, 16.6, 37.7. A piece falls a whole row at a time, say once every 500 ms. How do you get from one to the other?

Save the time up. Add each frame's `dt` to a **timer**. When the timer reaches the price of a step, pay for the step and keep the change.

```js trace
const STEP = 500; // one step every 500 ms
let timer = 0;

function update(dt) {
  timer += dt;
  while (timer >= STEP) {
    timer -= STEP; // pay for one step, keep what's left
    step();
  }
}

let row = 0;
function step() {
  row++;
}

for (const dt of [180, 220, 150, 260, 190, 1200]) {
  update(dt);
}
console.log(row, timer);
```

The last frame is a long one. Predict how many times `step()` will run on that frame, then play the six frames below. At the end, switch to **Reset to zero** and **One drop at most**. Compare how many rows moved and how much time is left. Move the **One row** slider to see which frames cross a threshold.

Try **Step through → Calls**. Each strip is one call to a function. Select `update #6` and use **Next** in the strip above the diagram. It follows that one call, skipping over the work inside `step`. Use the arrow under the diagram instead to visit every line. How many little calls fit inside that last update? The width counts recorded steps, so a long wait between frames costs no width at all.

```viz accumulator
{ interval: 500, frames: [180, 220, 150, 260, 190, 1200] }
```

Two details in that small loop do a lot of work.

**Subtract, don't reset.** When the timer reaches 530, a step costs 500 and 30 is left over. That 30 ms really did pass, so it counts towards the next step. Setting the timer back to 0 would throw it away, and how much gets thrown away depends on the frame rate. The speed would depend on the monitor again, just less obviously.

**`while`, not `if`.** One very long frame can be worth several steps. `if` would pay for one and leave the rest sitting in the timer; the game would fall behind real time. `while` keeps paying until less than one step is left.

This pattern is called a **fixed time step**: however uneven the frames are, the game itself only ever moves in steps of exactly the same size.

```quiz
Q: The timer holds 430. A frame arrives with `dt = 120`, and a step costs 500. After `update`, how many steps ran and what does the timer hold?
- [ ] One step, and the timer holds 0
- [x] One step, and the timer holds 50
- [ ] No steps, and the timer holds 550
> `430 + 120 = 550`. That's enough for one step, and `550 - 500 = 50` stays in the timer. Resetting to 0 would lose those 50 ms.
```

## Very long frames

Switch to another tab for ten seconds and come back. The browser paused your loop, so the next frame has a `dt` of 10,000 ms. With the code above, the piece would fall twenty rows in a single frame: through the floor, as far as the player can tell.

The usual answer is a cap. Any frame longer than some limit is treated as if it took exactly the limit:

```js
const dt = Math.min(now - last, 100); // never more than 100 ms
```

The game falls a little behind the wall clock when that happens, and that's the point: to the player, the game simply paused while they were away.

## Keep the clock out of the rules

Look again at `update(dt)` above. It doesn't call `requestAnimationFrame`. It doesn't ask what time it is. It's handed a number and it changes some data.

That split is worth protecting:

| Part | Knows about | Job |
| --- | --- | --- |
| The **loop** | The browser, the clock | Measure `dt`, once per frame |
| **`update`** | Only the game's data and `dt` | Decide what `dt` milliseconds do to the game |

Because `update` never looks at a real clock, you can feed it any time you like. Want to know what the game does in three seconds? Call `update` with 3000. No waiting, no browser. That's how the tests in this course check your game, and it's how you'll debug it.

```quiz
Q: Two players start at the same moment, one on a 60 Hz screen and one on a 144 Hz screen. With delta time and a timer that keeps its leftover, where are their pieces after 3 seconds at one row per 500 ms?
- [ ] The 144 Hz player's piece is further down
- [x] Both pieces have fallen 6 rows
- [ ] It depends on how even the frames were
> Both timers were fed the same 3000 ms in total, just cut into different-sized slices. 3000 ÷ 500 is 6 steps either way. That is the whole reason for measuring time.
```

## Keep the frame that broke it

A player says, “I came back to the tab and it only dropped once.” How do you check that fix tomorrow? Keep the time that caused the bug. For this experiment only, one row costs **200 ms**. How many rows can you buy with 435 ms? How much is left?

`console.assert(condition, message)` writes a complaint when the condition is false. The code carries on. This example has the bug on purpose.

```js trace
let timer = 435;
const cost = 200;
if (timer >= cost) {
  timer -= cost;
}
console.assert(timer === 35, 'Wrong leftover', timer);
console.log('Ready for the next frame', timer);
```

Choose **Step through**. Jump to the failed check. Does the timer hold enough for another row? In **Edit example**, change just the word `if` to `while` and run it again. Keep the same input and the same check. What changed on the way to the last line?

In the next drill you’ll use the game’s own interval again. You’ll write a loop that measures `dt` and an `update` that turns it into falling.

```checkpoint
Q: You paint a bright cell directly on the canvas. The next frame redraws the well and the colour disappears. Where would you store a permanent block?
L: m01/l1-the-grid
- [x] In the corresponding row of `grid`
- [ ] In the previous frame's `fillStyle`
- [ ] In the display's refresh rate
> Each paint starts from the data. A coloured pixel by itself never changes that data.
---
Q: A block appears at well row 8, column 5. Its position inside the piece is `shape[1][2]`. Where is the piece's top-left corner?
L: m01/l2-pieces-as-data
- [x] Row 7, column 3
- [ ] Row 9, column 7
- [ ] Row 6, column 4
> We added the offset to the corner on the way to the well. Subtract the row and column offsets to go back.
---
Q: Gravity costs 500 ms per row. Your timer starts at 480. Two updates add 30 and then 40 ms. How much time is saved for the next step?
L: m01/l3-loop-and-gravity
- [x] 50 ms
- [ ] 40 ms
- [ ] 550 ms
> The first update buys a row and saves 10. The second adds another 40. Resetting to zero would lose time on every step.
```
