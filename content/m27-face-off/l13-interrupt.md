---
title: "When should a bot abandon its plan?"
minutes: 16
---

Remember the board where 4-Wide could have taken a T triple but buried the entrance instead? The bot was following our instructions. We told it to build a beautiful wall. We forgot to say when another opportunity was worth more.

We could teach every possible strategy to every bot. Let's try something smaller. Keep the original policy, then let a **coach** interrupt a few important mistakes.

## Look at the cost of the advice

An immediate perfect clear is easy to defend. What about saving a streak if doing so punches two more holes in the stack? Or insisting on a combo at the cost of a hard-clear chain?

Try making the same recommendation with more and less room left.

```viz coach
{}
```

A second opinion is useful only if it values the original goal. Counter should still dig. 4-Wide shouldn't spend its wall on every single. If none of our exceptions fits, return exactly what the specialist chose.

## Reuse a search we already paid for

In the bot course, `choose` accepted an optional `consider` callback. It can see the actual landing offers, including the movement history we needed to recognise spins.

```js
const plan = choose(view, face, { ...settings, consider });
```

The callback can return another offer from the same set. No extra movement search. No secret access to the board. Adaptive even passes us its current specialist, so we can apply the same advice to it.

Here's a small version of the handoff. `?.(…)` calls the function only if it's present. `??` supplies the original pick if no advice comes back.

```js trace
const first = { move: "left", clears: 1 };
const other = { move: "hold", clears: 2 };
function review(pick, options) {
  return options.consider?.(pick, other) ?? pick;
}
const suggest = (a, b) => b.clears > a.clears ? b : a;
console.log(review(first, {}).move);
console.log(review(first, { consider: suggest }).move);
```

Make `suggest` return `undefined`. Can you still run a match without a coach?

## Help the plan survive

When a bank leaves almost no clear air, release can be a useful **move**, even without a lock. Restore room and ask the bot to plan again. This matters when the alternative would end a long streak.

Activation is different. It stops gravity without changing the grid. We can put it at the head of the existing input list.

```quiz
Q: Why don't we copy the old drop route to the end of a release command?
- [ ] The release counts as a hard drop
- [x] The floor and the active row can change. We want a fresh decision
- [ ] A bot may only spend one input per second
> An action can invalidate the assumptions behind the rest of the plan.
```

Open **Play** and step through **Hidden triple** with the coach both on and off. Watch the T in hold.
