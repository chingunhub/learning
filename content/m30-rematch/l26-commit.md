---
title: "When to give up a beautiful plan"
minutes: 13
---

Master has a triple five moves away. Ten rows of garbage are coming.

Before deciding to chase it, ask two questions. Is a great clear already available? How long can the bot afford to keep building?

## Revise a suggestion

Our existing `choose` function has a useful seam. Before it turns the chosen landing into plain commands, it lets a caller **consider** the whole board, the current style, all the offers and its preferred move.

That means we can test a new idea and keep the old bot for comparison. No second search for the set of first moves. No need to duplicate how seven personalities work.

```viz commitPlan
{}
```

Six empty rows is our cushion. It's a tuning choice. When incoming rows would use up that cushion, keep the original decision. In a later game mode, **the Zone** holds incoming garbage back for a while. Even there, physical space still matters.

### Make a second opinion optional

A refinement can decline to suggest anything. `??` keeps the original plan when the callback returns `null` or `undefined`. What object survives this example?

```js trace
const proposal = { reason: 'build', keys: ['left', 'drop'] };
function keepUnlessBetter(first, rethink) {
  return rethink(first) ?? first;
}
const result = keepUnlessBetter(proposal, () => null);
console.log(result === proposal);
```

Now have the callback change the first move's `reason` before returning `null`. You've just found why “I didn't return a replacement” alone can't guarantee that the original plan is intact.

## Strategies disagree

- Master will pass up a small clear to build a triple. A T-spin double already in hand is too valuable to throw away.
- Speed Demon will take a four-line clear now. When there's time to build, a short double hunt suits its pace.
- Perfect values an exact finish over a memorised invitation. A mere estimate shouldn't interrupt a working opener.
- The other specialists keep their original priorities.

And Adaptive? Follow **the style it chose this turn**. Give it a little extra patience if the last decision started a concrete plan. Still ask `adapt` every time. An urgent defence or a spin available now outranks our patience.

```quiz
Q: Adaptive is following a setup when garbage changes the board. Which value is safe to carry across the change?
- [x] A preference to keep trying this style
- [ ] The list of all future inputs from the old proof
- [ ] The old hole count
> We can remember intent. Each placement still needs to start from the board we actually have.
```

## Give the next caller a turn

A battle may have an even stronger reason to change this move, such as saving a long chain. Wrap the original callback. Call the outer one with your revised candidate, then honour what comes back. The final choice might even be to release the Zone instead of placing anything.
