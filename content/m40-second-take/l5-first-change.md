---
title: "Catch a disagreement before it disappears"
minutes: 11
---

Two pieces start in column 4. One player taps Left and then Right. The other player waits. At the end both pieces are in column 4.

Did they play the same game?

## Look for the first witness

Start at the end of the two tracks. Walk backwards until you see a difference. Now try **First change**. It can take you somewhere quite different from the last mismatch you noticed.

```viz replay-first-change
{}
```

We need the earliest disagreement. You might be tempted to compare only the middle frame and skip the first half when it matches. That shortcut needs a property we don't have. Once the games differ, they're allowed to agree again. Even all the frames after the middle might match.

For two minutes of play there are at most 6,000 steps. Walk forward, in order. Each reader from [the playhead lesson](/learn/m39/l3-playhead) will usually advance one step per call.

## Describe a state in words and numbers

Two fresh arrays with the same contents fail a strict equality check. Two readings of the same changing object can give the opposite problem. Pick out the facts you want to compare while each world is at the requested frame.

```js trace
const a = { col: 4, row: 8, gravity: 480 };
const b = { col: 4, row: 8, gravity: 460 };
console.log(a === b);
for (const field of Object.keys(a)) {
  console.log(field, a[field] === b[field]);
}
```

The pieces overlap exactly. In one more step only the first has enough time to fall. The supplied `inspect` collects simple values, including timers and a string for the stack. You can now compare with `!==`. It also gives fields a predictable order when several change at once.

```quiz
Q: The last frames match. Can you infer that all earlier frames also matched?
- [ ] Yes, if the seed matched
- [ ] Yes, if both scores match
- [x] No. A later command may have undone the visible difference
> A search that skips an interval because its endpoint matches can miss a temporary disagreement.
```

## Give the search two readers

Take a function that can answer “what can you see at frame n?” and call it for each side. The search doesn't need to know how a bag works, or even whether it's watching a game. A short array of observations works for a unit test.

Read each side once per frame. As soon as you find a changed field, return its name, the frame and both values. Include the endpoints of the requested interval. A range like 6 through 6 still deserves a look.

In the drill remove one successful Right. At the first change, write down the old and new columns. Step back once. If the picture already disagrees, investigate the reader before blaming the engine.

A different input can also hit a wall. A matching observation means only that the fields you inspected match. Look at the command strip to distinguish the attempt from its effect.
