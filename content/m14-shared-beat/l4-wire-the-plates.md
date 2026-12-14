---
title: "Wire a door to its plates"
minutes: 8
---

In Receiving, you can stand on a pressure plate and watch a door open. The door closes as soon as you walk away. Try parking the crate there instead. The same little piece of terrain suddenly does two different jobs in the puzzle.

```viz-grid
{theme:'vault',title:'A channel needs every plate',size:26,boards:[
 {title:'One plate covered',rows:['#..A..#','#@.$a.#'],note:'A is closed'},
 {title:'Both covered',rows:['#..A..#','#@..$.#'],note:'A is open'}
]}
```

The actor and the crate hide the floor under them. In the first board the two plates are under the actor and the visible `a`. In the second they are under the actor and the crate. Keep looking at `room.tiles` when you need the circuit layout. The drawing only shows the topmost object.

## Give each letter its own circuit

A room can have several `a` plates and several `A` doors. Every `a` must be occupied to open the A doors. Channel `b` works independently. A room with a B door and zero b plates keeps that door closed. JavaScript's `[].every(...)` returns `true`, so you have a real edge case to handle.

### A circuit with nothing connected

An empty channel is a surprisingly good test of what `every` does. Here the callback prints every cell it examines. How many calls will the last list produce?

```js trace
const covered = new Set([2, 7]);
for (const plates of [[2, 7], [2, 5], []]) {
  const all = plates.every(cell => {
    console.log('Checking', cell);
    return covered.has(cell);
  });
  console.log(plates.length, all);
}
```

Imagine the method looking for the first counterexample. With an empty list it can't find one. Your puzzle has a second requirement. There has to be a real circuit in the first place. Change only the final logging line to print the answer you actually want for the door.

Remove the last plate entirely. Watch what the Boolean expression does. On a real board you may have to count plates separately from the weights placed on them.

```viz circuit
{}
```

```quiz
Q: There are two a plates and one b plate. A crate covers the first a and an echo covers b. Which doors admit a runner?
- [ ] A and B
- [x] B only
- [ ] Neither until the live runner steps on a plate
> Any actor or crate is a weight. The second a is still empty.
```

In the drill, select **Twin plates**. Add the left weight, then the right one. Predict which button press will open the door and which press will close it again.
