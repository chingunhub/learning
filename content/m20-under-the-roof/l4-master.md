---
title: "What is a spin worth to a bot?"
minutes: 12
---

A T triple leaves a single block hanging above an empty square. A plain placement covers no holes. Which one should Master choose?

A bot that hates holes more than anything might decline a brilliant move. A bot that loves spins at any cost might make a T spin that clears nothing right under the ceiling. We'll give this one a reason to be excited **and** a reason to live.

## Count the cost of leaving a mess

You already measure total height, holes and bumpiness. Add one more consideration. A column that reaches 15 cells is getting uncomfortably close to the spawn area. Going from 15 to 16 should be more painful than going from 11 to 12.

```js trace
const tallest = 15;
const danger = Math.max(0, tallest - 12);
const penalty = 4 * danger ** 2;
console.log(danger, penalty);
```

Let the roof climb another three rows. The height above the limit has doubled. What happened to its cost?

At 12 it's free. At 13 it costs 4. At 16 it costs 64. Nothing special happens in the rules at 12. It's a decision about how careful to be.

```viz master
{}
```

## Two different kinds of points

This bot's internal grade for an offer has no effect on the scoreboard. Lowering a penalty makes the bot less worried about something. It doesn't make a move any safer.

Give all the bots a basic opinion of the stack. Give Master a second layer of preferences. A difficult clear earns a premium. A spin clear gets more. A T earns a little extra attention. A spin with no lines gets **no** premium. This last rule keeps a cheap flourish from beating a move that prepares something useful.

## The trap in starting at zero

```js
const choices = [-32, -19, -24];
```

Which one wins? If you initialise the best value to zero, all three lose to a move that doesn't exist. Instead, start with **no winner**. Accept the first candidate, then ask whether each new grade is strictly better.

A tie goes to the first offer. You can then reconstruct a decision from a seed. Stable choices make the next experiment much easier to debug.

```quiz
Q: A flat double worth 8 faces a spin with value 8. If the flat double appears first and a tie goes to the first, which comparison is right?
- [x] Replace the current winner when value > best.value
- [ ] Replace the current winner when value >= best.value
- [ ] Start at 8 and ignore both
> A strict comparison keeps the order you got from the search.
```

## Watch a chain break

A plain clear ends a difficult chain. Charge a few points for giving that up, but cap the charge. If losing a chain of 50 costs a hundred points, Master may prefer to lose the game. Test more than one chain length with the very same position.
