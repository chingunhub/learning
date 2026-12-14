---
title: "Take the controls in midair"
minutes: 16
---

The bot starts a beautiful spin. You know a better turn. Take over.

Now the piece is yours. Until, 120 milliseconds later, it drops by itself. There's an old command in the queue. The bot is still playing.

## Keep a cursor into the route

A program holds the original decision, the commands with their times and the index of the next command. Each update can visit all the commands due by this instant. Move the cursor as you go.

Try taking control after the first slide. Let the original deadline pass. What does the cursor do when nobody throws the old program away?

```viz handoff
{}
```

## What changes hands?

Keep the grid, rotation, position, chain, timer and current piece. Clear the old driver's held keys, queued inputs and plan. A bot taking over from a person must read the **current pose**. Starting a new game here would spoil the point of the exercise.

Give the seat a version number. Every time the current plan ends or becomes invalid, increment the version. We'll use that number later to reject a reply from a background worker that was still thinking when you took control.

## A failed route is evidence

If the third input is refused, the fourth one may belong to a completely different position. Don't continue to the drop. Keep what actually happened and ask for a new plan from there.

```quiz
Q: A bot is partway through a planned switch from 4-Wide to Counter. The player takes over before the drop. Should the Counter plan get one turn older?
- [ ] Yes, the bot already thought about this turn
- [x] No, the bot never completed that decision
> Only commit a new tactic after a successful lock. A forecast isn't a turn played.
```

## Three return values

No input due yet and an early release are different things. We'll return `undefined` when the battle has nothing to resolve, `null` when it needs a turn without a lock, and a landing note for a real placement.

Don't use `if (note)` for the first distinction. It would silently swallow the release.

Run the faulty dispatch. Rewrite just the condition so a release reaches the resolver.

```js trace
for (const note of [undefined, null, { lines: 0 }]) {
  if (!note) console.log("Nothing to do");
  else console.log("Settle", note);
}
```

Why doesn't the lock with zero lines suffer from the same bug?
