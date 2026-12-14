---
title: "Fit a turn into half a second"
minutes: 12
---

Give both rivals two pieces per second. One route is `['drop']`. The other involves hold, a slide, fifteen down steps, a kick and a drop.

If we sleep 50 milliseconds after every command, the first player will be twenty times faster. If we execute every command in one paint, nobody gets to watch the spin.

## Buy a piece of time

At two pieces per second, the budget for each placement is 500 ms. Reserve 24% for thinking. Divide the rest among the inputs.

A step down is cheap because a human could hold a key. A turn, hold or sideways input is worth three of those steps. The final drop gets four. Try changing the speed without changing the moves.

```viz rhythm
{}
```

## Aim for an arrival time

Let's use just `left` and `drop`. Three plus four gives seven total units. The first command is due after **3/7 of the movement time**. The drop is due after **7/7**.

```js trace
const start = 800;
const duration = 500;
const total = 7;
let spent = 0;
for (const cost of [3, 4]) {
  spent += cost;
  const fraction = .24 + .76 * spent / total;
  const at = start + duration * fraction;
  console.log(Math.round(at));
}
```

Split the slide into three cheap inputs. Which deadline stays put?

The last command always lands on the end of the budget. A slow paint might present it a few milliseconds late. We won't add a new wait for each missed input.

## Speed belongs to the strategy

Some simple building patterns lend themselves to faster placements. We'll give Speed Demon an 18% lift and 4-Wide 12%. An Adaptive bot currently playing 6–3 should feel like Speed Demon. Use the style of the decision, even when the face on the scoreboard is Adaptive.

Give every move a little variation too. Use a separate random roll to move the interval ten percent either way. During a comparison, a roll of 0.5 gives us the middle value.

```quiz
Q: A long route was scheduled for a 400 ms turn. The tab paints after two commands were due. Do we wait a fresh interval after the first command?
- [ ] Yes, otherwise the first move won't stay on screen
- [x] No, run both in order and keep the original deadline
> Our schedule records deadlines, not delays between callbacks. Repeated waits would make the whole turn drift.
```
