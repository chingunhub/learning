---
title: "A forecast you can replay"
minutes: 20
---

The box grader likes a neat wall. But “highly rated” and “can be emptied” are two different promises.

Ask for evidence. If Perfect thinks a finish exists, we should be able to watch every last piece land.

## Count down in rows

Suppose the board has twelve occupied cells. Seven more pieces bring the total to forty. If they're all going to disappear, how many rows can that many cells fill?

Four. After the first clear, there are three rows left to fill. A placement that stretches above that limit **before** the clear cannot be part of this particular plan. Why? The cell above the limit would require an extra row's worth of material.

```viz boxSearch
{}
```

A placement with no clear spends a piece but keeps the same limit. When the limit reaches zero, there's no place left for an occupied cell. We have a finish.

## A budget counts questions, not depth

Use the same depth-first recipe as the earlier exact search. First use `lengths` to discard impossible areas. Then order successors with the box grader. Try one branch all the way, back up and try another.

Remember the state, hold, queue position and remaining height. Siblings can lead to the same problem. The index always advances, so a branch cannot lead back to an ancestor with the same key.

Each new nonempty problem we expand spends one unit. Reaching an empty board costs nothing. A budget of one can therefore prove a two-placement finish if we already know the first real offer.

```quiz
Q: You exhaust the budget while considering the first legal root. Which statement is justified?
- [ ] There is no perfect clear
- [x] The search did not prove a finish within its limits
- [ ] The best shape is guaranteed to work
> Some legal first moves may never have been tried. Later turns also use straight projections and a limited preview.
```

### Count work once

Imagine a search meeting A along two different paths. In this toy tree, each letter is a complete state key. Reaching the same state again is free. How many different places can we inspect?

```js trace
const visits = new Set();
let budget = 2;
for (const name of ['A', 'A', 'B', 'C']) {
  if (visits.has(name)) continue;
  if (budget === 0) break;
  visits.add(name);
  budget--;
  console.log(name);
}
```

Move the subtraction above the visited check. Run the same sequence. Caching just lost part of its benefit, even though the code never expands A twice.

## Bring back the path

The deepest call knows it has succeeded. Each caller knows which child succeeded. As the recursion returns, insert that child at the front of a list. At the top, put the first real landing in front of that list.

In Play, the viewer independently replays the projected states with the engine's old straight-drop search. This is an important check. Our compact model assumes clear air above each future piece. Near a low ceiling or after a garbage rise we must ask again using the actual board.

Start with **Seven to empty**. Lower the budget until the proof disappears, then bring it back. Step backward from the empty well. Which slot was the very last piece waiting for?

```checkpoint
Q: A piece row is `0b0110`. The board row is `0b1010`. Which calculation proves the rows overlap?
L: m29/l20-footprints
- [x] Their bitwise AND is `0b0010`
- [ ] Their bitwise OR is `0b1110`
- [ ] They use the same number of bits
> AND keeps only positions occupied on both sides. A single shared bit is a collision.
---
Q: I is active, hold is empty and the queue reads T, J, L. The bot holds, then places the T. Which pair describes the next turn?
L: m29/l21-future-turns
- [x] J active and I in hold
- [ ] T active and I in hold
- [ ] J active and T in hold
> Filling an empty pocket spends one queue entry before the lock. The lock advances again.
---
Q: Two different routes reach identical packed rows. The queue cursor and pocket match too. Why save a route along with a successful forecast?
L: m29/l23-prove-the-finish
- [x] The game still needs commands from the live root
- [ ] A row mask remembers the order of all the turns
- [ ] A proof cannot include a hold
> A solved position tells us there is a finish. A path tells us which legal inputs to play first.
```
