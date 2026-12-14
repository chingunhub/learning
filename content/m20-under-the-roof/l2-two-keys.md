---
title: "When to remember a second route"
minutes: 15
---

Here's the nasty part of that S puzzle. It doesn't even take two different facings to create it.

| Route | Row | Column | Facing | Last movement |
| --- | ---: | ---: | ---: | --- |
| Left, turn, fall | 17 | 2 | 1 | Fall |
| Down 17 times, turn | 17 | 2 | 1 | Kick |

Both routes end in the **same pose**. Your old search sees the first one, writes `17,2,1` in its visited set and throws the other one away. Let's put a breakpoint right there.

```viz arrivals
{}
```

## Two questions at the same door

Think about what changes when you try to move **again**. Can the second S slide through a wall that the first S can't? Of course not. Look at `move`. Once a new input succeeds, it supplies fresh evidence of its own. Every subsequent legal input is available from either arrival.

But can the second S **lock right now** for a different reward? Yes. It's already grounded. The change we made to `drop` keeps the turn.

That suggests two separate decisions.

1. **Expand** this pose only the first time you see its row, column and rotation.
2. **Report** a grounded arrival the first time you see its four cells and spin kind.

Check the second question even when the first answer is no.

## What to use as a key

JavaScript sets remember objects by identity. These two arrays look the same on paper. They're different objects.

```js trace
const poses = new Set();
poses.add([17, 2, 1]);
console.log(poses.has([17, 2, 1]));

const key = [17, 2, 1].join(',');
poses.add(key);
console.log(poses.has('17,2,1'));
```

Use a `Map` for the second decision. Give it a key that identifies the outcome. Store the actual piece, inputs and spin as the value. The array you return is the list of values.

```quiz
Q: Can you use the pose as the outcome key if you include the spin?
- [ ] Yes. The shape can only occupy four cells in one way.
- [x] It can leave duplicates. Two facings of an I can occupy the same four cells.
- [ ] It would prevent the queue from growing.
> A facing matters to the next kick. After locking, the board remembers just the cells and the score remembers the spin.
```

## How to get the inputs back

A child keeps a link to the parent that led to it. There's no need to copy an entire route at every step. The first CPU already did this. Read `cpu/search.js` and notice the last little loop in `routeTo`. It removes a run of final down steps. The hard drop can cover exactly that distance.

Don't remove any downward steps **before** a turn. The height at which a kick is tried can make the whole difference.

## Where this shortcut stops working

For now we're asking which positions can be reached if the board waits for a decision. Suppose instead you had a limited number of floor moves or an input deadline. Two visits to the same pose might have different moves left. Then the first question would need more information too.
