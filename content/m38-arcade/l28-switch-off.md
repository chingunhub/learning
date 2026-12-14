---
title: "Three ghosts behind the menu"
minutes: 19
---

Open a match. Return to the menu. Do it twice more. Now one press of Space lands three pieces and the browser fan spins up.

The old canvas is gone. Its animation callback, keyboard listener and worker pool all remember it just fine.

Visit a room a few times with and without cleanup. Count what a **single** keypress costs.

```viz resource-frames
{}
```

## Give each room a lifetime

For every long-lived resource you take, save a small function that can give it back.

| Start | Finish |
| --- | --- |
| `addEventListener` | `removeEventListener` |
| `requestAnimationFrame` | `cancelAnimationFrame` |
| `createPool` | `pool.stop()` |
| `ocean` | `scene.dispose()` |

You already used that pattern when the menu handed back its click listener. Collect the functions in one array shared by a handful of methods. Each new visit gets a fresh array.

## Which goes first?

Suppose you first create the room, then attach its controls, then ask a worker to find the next move. If the room disappears first, the worker might try to paint its last answer onto a missing canvas.

```js trace
const finish = [];
for (const name of ['room', 'controls', 'worker']) {
  finish.push(() => console.log('end', name));
}
while (finish.length) {
  const undo = finish.pop();
  undo();
}
```

Replace `pop` with `shift` to see the alternative order. Each closure captures the name of the thing it owns. Releasing in reverse order is a natural fit when later pieces depend on earlier ones.

## The frame you didn't cancel

The browser returns a ticket for **one** future call. That ticket is spent when the callback begins. Every new request has its own ticket. Your cleanup needs to read a variable that holds the latest pending one.

Now let the room end **inside** the callback. Maybe a final hit emptied the stage and opened the results room. If you request another frame after the draw no matter what happened, a new loop can escape through the closing door.

```quiz
Q: Frame 3 is drawing. The player clicks a menu button after it ends and frame 4 is pending. Which ticket must cleanup cancel?
- [x] The one returned for frame 4
- [ ] The first ticket we ever got
- [ ] The time value passed into frame 3
> Each call schedules one callback. A timestamp is a clock reading, while a ticket identifies a pending request.
```

You can request the next frame **before** calling the draw function so it already exists if the room ends. Or check whether the room is still open before requesting another. A callback already handed to the browser should check that flag too.

## Make it safe to leave twice

A person can press Back at the very moment a match finishes. Close the room before running the first cleanup. A second call to `end` then has nothing left to do. Run each cleanup in its own `try` block. A broken sound device needn't keep seven workers alive.

Now the arcade can afford to stay open. In this drill we still stop at the exit. Use the return test to see the last room let go of its resources before starting the next one.
