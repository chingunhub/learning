---
title: "A route under the ledge"
minutes: 14
---

The first bot can make a good decision and still miss the best move in the room. In **Ledge**, a square fits on the floor under the left-hand roof. Dropping vertically above that spot lands on the roof. Which sequence of buttons gets it underneath?

```viz-grid
{ title: 'Enter from the open side', size: 20, steps: [
  { rows: ['###OO.....','...OO.....','..........','.....#####'], caption: 'There is a channel beside the roof. Start the descent there.' },
  { rows: ['###.......','..........','...OO.....','...OO#####'], caption: 'Now the square is below the roof. The floor prevents another step down.' },
  { rows: ['###.......','..........','OO........','OO...#####'], caption: 'Slide left along the floor. A zero-distance hard drop locks the piece here.' }
] }
```

## Search positions one button at a time

A position, or **pose**, has a row, a column, and a rotation. The engine tells you which pose follows one input. This gives you a graph without ever having to draw all of it. Start with the current pose in a queue. Take one pose from the front, try its legal neighbors, and add each newly discovered pose at the back. This is **breadth-first search**.

The visited set solves a real problem. Left followed by right can return to exactly where you started. Mark a pose when you enqueue it, before another route gets the chance. Keep the rotation in that key. Two pieces at the same origin can have different futures.

Take four positions named A to D. A list in `edges` contains the places one button can take you. D has two ways in. Guess how many times it will reach the queue.

```js trace
const edges = { A: ['B', 'C'], B: ['A', 'D'], C: ['D'], D: [] };
const queue = ['A'];
const seen = new Set(queue);
for (let head = 0; head < queue.length; head++) {
  const node = queue[head];
  for (const next of edges[node]) {
    if (seen.has(next)) continue;
    seen.add(next);
    queue.push(next);
  }
}
console.log(queue);
```

Two details work together. `new Set(queue)` reads the original entries once. It won't notice later changes to the array, so we add to both collections. And `head` advances while the array grows. We can keep old entries for reconstructing a route without repeatedly shifting the front of the array.

Try marking a node only when it reaches the **front**. Stop just after processing C. Who else got a chance to enqueue D?

### Watch the queue grow

Here the left roof hangs one row lower than in the drill. There is just enough height for the O. To keep the graph readable, this experiment uses only down, left and right. Each state is one **top-left cell**. No turn can change this square.

Try stopping a search the moment a piece hits the ground. Run it with that shortcut on and off. Then raise the roof and test again. A bug can pass one board and fail the next.

```viz frontier
{}
```

## Save enough to replay the route

A queue entry can remember a parent and the input used to reach it. At a grounded pose, follow the parents back to the start, reverse that list, and append a hard drop. You can replace a final run of down inputs with the drop. Earlier down inputs may be essential to a tuck.

Use `landingKey` to report each set of four occupied cells once. The search still visits distinct facings. The movement helpers include the engine's kicks, and the turn-based arena waits while you plan. This models reachable board shapes under those rules. A score based on the last turn of a spin would need to remember additional history.

```quiz
Q: A piece cannot move down any farther. What should the search do?
- [ ] End the whole search
- [x] Record a possible lock and still try sideways moves and turns
- [ ] Discard the pose because it has no downward edge
> The square in the example reaches the target by sliding after it touches the floor. The player decides when to commit.
```
