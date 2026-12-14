---
title: "Let the game run ahead of the picture"
minutes: 10
---

You saved the picture. How quickly can we get back to play?

Open `engine/game.js` and look for `update`. During play, it adds time to the drop or lock clock. During a clear, it checks another clock and finishes the landing when the wait is up. Starting the next piece has a clock too.

```viz-flow
{
  title: 'One landing with a clear',
  nodes: [
    {id:'a',col:0,row:0,label:'clearing',sub:'save the picture'},
    {id:'b',col:1,row:0,label:'entering',sub:'accept the buffer'},
    {id:'c',col:2,row:0,label:'playing',sub:'Left works again'},
  ],
  edges: [{from:'a',to:'b'},{from:'b',to:'c'}],
  steps: [
    {focus:['a'],caption:'The piece has already locked. Your snapshot still sees the full rows.'},
    {focus:['a>b','b'],caption:'Finishing the clear scores it, queues a landing note and spawns a new piece. This update returns.'},
    {focus:['b>c','c'],caption:'A second update takes care of a buffered hold or turn. The new piece can move now.'},
  ]
}
```

## Zero is a useful amount of time

Here's a smaller version of the first clock.

```js trace
let timer = 0;
const delay = 0;
const dt = 0;
function finish() {
  console.log('Transition!');
}
timer += dt;
if (timer >= delay) finish();
```

Replace `>=` with `>`. The duration is still zero, and the result is different. You'll notice this sort of one-frame delay most when you try to move the next piece immediately.

Set `timer`, `dt` and `delay` all to zero. Does `finish` get called? Yes. Zero is **equal to** zero.

Our stage sets `game.clearDelay` and `game.entryDelay` to zero when it makes a game. That doesn't call `update`. It just sets a price. You still have to visit each state to pay it.

Gold marks the instant you press Left. Drag the tap across the end of the red interval and run the clock at quarter speed. Look at the new piece while the last row is still fading.

```viz latency
{}
```

```quiz
Q: The game is clearing. You call update(game, 0) once. A new piece fits. Why might Left still do nothing?
- [ ] The computer cannot draw quickly enough
- [x] The clear branch returned with the game in entering
- [ ] A zero delay makes entry last forever
> Each branch does one job and returns. Ask the game for its new state before deciding on the next job.
```

## Why two questions beat a loop here

Two independent `if`s can both run. An `else if` would skip the second test as soon as the first one succeeded. A loop that waits until play resumes can get stuck forever if spawning ends the game.

A landing that cleared nothing goes straight to `entering`. Pausing hides either state. Read `gameState(game)` every time you decide what is allowed.

## Hand the picture over once

The landing note comes out of `takeEvents(game)`. It knows about score and spin. You know the colours. To join records, spread the fields into a fresh object and give the picture a name.

```js
const frame = { ...note, cells };
```

Afterwards the rules can forget the landing. You'll be able to draw `frame` at age 20 ms, 80 ms or 300 ms without touching the next piece. In **Four**, press Left immediately after the drop. The event strip should still be full of colour.
