---
title: "When a timer outlives the connection"
minutes: 11
---

A learner has three copies of the game open. The server goes away. Each copy tries to reconnect in its drawing loop, sixty times a second. How much work did we just ask the server to do while it's recovering?

## Back away

We'll give a dropped player a quick first attempt. Wait 250 ms. If that attempt fails, wait 500. Then 1,000. Then 2,000 for this and each later attempt. That's **exponential backoff with a cap**.

The retry controller makes **one attempt** when asked. The result of that attempt determines whether we need another. It never sets up a repeating interval.

```viz retryClock
{}
```

Try scheduling twice before the first timer runs. Then let an old callback turn up after a reset. What should it be allowed to do?

## A tag captured in a closure

Imagine callback A was scheduled for Friday. You cancel, reconnect, lose the link again and schedule callback B. The timer ID might even be reused. Let's give each job a number of our own.

We'll keep the callbacks in variables and play the timer's part ourselves. Which value does each returned function take with it?

```js trace
let generation = 0;
function schedule() {
  const myTurn = ++generation;
  return () => {
    if (myTurn !== generation) return;
    console.log("Opened", myTurn);
  };
}
const a = schedule();
const b = schedule();
a();
b();
```

Try opening B first. Then advance `generation` once more before either callback runs.

On reset, advance `generation` even when there is no pending job. An old callback only gets to read a number and return. It can't open a new connection **or** clear the reference to a newer timer.

## Who is waiting for whom?

Clear your job reference **before** calling `open()`. A simulated failure can ask for the next attempt from inside `open`. If you still look busy, that retry will be lost.

Our server already owns the eight-second deadline. The browser can only estimate it. In Play the preview limits the automatic attempts and keeps the manual button for one last check.

```quiz
Q: When should the next delay return to 250 ms?
- [ ] Every time a timer fires
- [x] When we reset after success or abandonment
- [ ] As soon as a timer ID changes
> Firing a timer has only started an attempt. Until we succeed, failures should keep getting farther apart.
```

Turn on **Auto return** in Network. Set **Fail first** to 2 and cut the link. The first two attempts are local simulations. The third opens a real socket and sends a real claim. Try the same thing with a manual return during the wait.
