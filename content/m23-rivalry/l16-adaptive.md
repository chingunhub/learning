---
title: "Teach a bot when to change its mind"
minutes: 12
---

You invite all six opponents to solve the same turn. 4-Wide says 32. Master says 27. Counter says 41. Which move should Adaptive choose?

We don't know. They're measuring different things. Counter gave itself credit for digging. 4-Wide penalised an early clear. Master valued a spin. Picking the largest number rewards whichever bot uses the biggest units.

## Choose a question before a move

Look for signals in **one shared position**. Is there an empty-board finish? An immediate emergency? A T slot? An existing wall worth spending? Only then ask one specialist to pick the move.

```viz adaptive
{}
```

## Why an adaptive bot can feel indecisive

Suppose every tiny change in the stack chooses a new favourite. Speed Demon lays a shelf. Master turns it into a lip. Stacker fills the space. Speed Demon starts digging a new shaft. None of the plans lives long enough to pay off.

Keep a small record of the previous decision.

```js trace
const before = { style: 'wide', why: 'wall', age: 3 };
const next = { ...before, age: before.age + 1 };
console.log(before, next);
```

One committed turn has passed. Now imagine running the search five times for a **single** turn. Which object should each attempt receive?

Age counts **committed pieces using this style**. It has nothing to do with wall time. If we ask for fifteen forecasts while the same piece falls, the plan shouldn't get fifteen turns older.

## Stay a while, with exceptions

Give a new plan four committed pieces before reconsidering ordinary preferences. Let a guaranteed victory, real threat or strong immediate opportunity interrupt that agreement. Think of that order as part of the bot's design. You can change it and measure the difference later.

```quiz
Q: The bot is considering its second piece as 4-Wide when five garbage rows threaten an imminent top-out. Should the minimum age stop it switching?
- [x] No. Check the emergency before the minimum age
- [ ] Yes. Four is an engine rule
- [ ] Make the clock count faster
> Our minimum commitment is a preference. It stops small changes of mind without preventing a rescue.
```

The selector itself should have no hidden memory. Give it the previous intent and get a proposed next one back. The game will store that proposal only after the chosen inputs actually work.
