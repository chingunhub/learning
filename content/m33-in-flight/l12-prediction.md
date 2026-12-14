---
title: "Draw a move before the reply"
minutes: 14
---

Turn the delay up. Hold a piece near the wall and tap left. The server has to see the key before it can decide anything. **Your eyes don't have to wait that long.**

## Your bot already knows how

In the first CPU course we asked whether the falling piece could move through a gap. `afterInput` tried the actual movement on a scratch object. No gravity, no time, no sound.

The renderer can ask the same question. Start from the **last confirmed picture**, take the list you built in the last drill and apply each unplayed move in turn.

Trade the whole well for a single column number. Can you make the same prediction twice without changing the confirmed position?

```js trace
const picture = 4;
const pending = ["left", "left"];
function tryIt(x, key) {
  if (key === "left") return Math.max(0, x - 1);
  return x;
}
let idea = picture;
for (const key of pending) {
  idea = tryIt(idea, key);
}
console.log("Draw at", idea, "confirmed at", picture);
```

Set `picture` to 3 and remove the first pending key. That's the next reply. What if the server still says 4?

```viz poseGuess
{}
```

Play through the steps. When the picture for the first move arrives, all we still owe the drawing is the second move. Try starting the calculation from the last **drawing** instead. That's how a piece ends up moving three columns for two keys.

## Plan for being wrong

Now change the server's response. Gravity might have put a foot of the T behind a wall before your first key arrived. The next picture wins. We build a **new** guess from it and the remaining keys. That correction is called reconciliation.

We'll predict a tap of a direction, even if you keep holding it. Automatic repeat and gravity live on the server clock. A release has no single step to draw.

## Where to stop

A drop with room above the stack and another visible piece? Our simulator knows how to build the next picture. A drop that will clear a row? That could earn points, attack, cancel, change a chain or move the floor. A Zone key is just as uncertain.

Use a **boundary**. Keep every safe change leading up to it, then stop the entire list. Don't draw a guess for the next piece until the server tells you which turn it's in. A rejected move into a wall is simpler. Nothing about the turn is uncertain, so try the next input.

```quiz
Q: The first unplayed key is a drop that would score. The next is left. What should the local drawing do?
- [ ] Shift the falling piece left
- [ ] Display the points, then shift the next piece left
- [x] Keep the last safe picture and wait
> Skipping the drop but predicting left would apply that key to the wrong piece. The next server picture will also tell us which keys to remove.
```

Try **Network → Predict** in the drill. Give it 250–400 ms of one-way delay. You can switch the guess on and off during a turn. In Crossfire, even a confident guess has to wait before the first four-line clear.
