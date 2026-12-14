---
title: "Two hands on the same crate"
minutes: 12
---

Two runners reach the same crate. If your engine moves the echo first, a runner who was standing beside that echo may see an empty cell where the crate used to be. Simply reversing your actor array could change who gets through the room. A puzzle about repeating the same walk needs a predictable answer.

You already wrote `propose` to describe an attempted move against one starting board. Give every actor that board. Now decide which proposals can coexist.

| Attempts during one beat | Result |
| --- | --- |
| Two actors push box 12 to cell 13 | Box 12 moves once. Both actors enter 12. |
| One actor pushes 12 to 13, another pushes 12 to 17 | The box stays at 12. Both pushers stay. |
| Boxes 11 and 13 both aim for cell 12 | Both boxes stay. |
| A box and a walker aim for the same free cell | The box lands there. The walker stays. |
| Two ordinary walkers aim for one cell | Both arrive. Echoes can overlap. |

Trace the same request in two ways. Look for a blocked proposal first, then for two individually legal plans that conflict. The mint border in **Together** means both actors share one tile.

```viz claims
{}
```

## Work out the boxes first

If no other push disagrees about a box's destination or claims that destination for a different box, the push can go ahead. After you've considered **all** claims, you know the set of successful box landings. Only then is it possible to settle ordinary walkers. A canceled push reserves no floor.

### What should be counted once?

Two actors can agree about a single box. Add their proposed origins to a `Set`. Which number describes people, and which describes boxes?

```js trace
const plans = [{ from: 4, to: 5 }, { from: 4, to: 5 }];
const origins = new Set();
for (const push of plans) origins.add(push.from);
console.log(plans.length, origins.size);
```

Now change the second destination to 3. The number of origins stays exactly the same, but there is no longer agreement about where the crate should land. A set of origins can help you count a successful push once. It cannot prove the push is safe. Keep the original proposals until you've checked both kinds of conflict.

```quiz
Q: Three actors give the same box these destinations in order: east, east, south. What happens?
- [ ] It goes east because two out of three agree
- [ ] It goes wherever the oldest echo pushed
- [x] All three pushes fail
> Any disagreement about a box cancels all pushes on it. There is no vote or turn priority.
```

Select **Crossing paths** and decide where the walker will end up. Flip **Before / after** to see whether you accounted for the box's landing.
