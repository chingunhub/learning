---
title: "Can someone beat your puzzle alone?"
minutes: 14
---

The workshop map looks like a proper puzzle. There is an exit, a door, and a plate around a corner. Then someone walks **under** the door and reaches the exit alone. A convincing-looking map and a working echo solution still leave this question open. Did the player ever need the echo?

## Send a solo runner through every reachable state

Use a first-in, first-out queue. Begin with the starting world and depth zero. Remove one world, try the four directions with `stepWorld`, and add unseen results to the back of the queue. All worlds one step away come out before worlds two steps away. The first win is the shortest solo escape.

Choose the two children of spawn in the picture. The highlighted route shows how you got there. If you visit the lower cell first, which worlds are still waiting?

```viz-tree
{theme:'vault',title:'A tiny solo search with rows @.E and .##',
 root:{id:'start',label:'Cell 0 · spawn',note:'Up and Left both return to the starting world. There is no need to enqueue either.',board:['@.E','.##'],children:[
 {id:'right',label:'Right → cell 1',note:'One more Right reaches the exit. It joins the queue behind the other world at depth one.',board:['.@E','.##'],children:[{id:'exit',label:'Right → cell 2',note:'The second Right reaches the exit in two beats. Both one-beat worlds leave the queue first.',board:['..@','.##'],mark:[2]}]},
 {id:'down',label:'Down → cell 3',note:'A dead end. Up returns to spawn. All other inputs stay here, so the queue gains nothing.',board:['..E','@##']}]},
 steps:[
 {focus:['start'],reveal:{start:'0 beats'},caption:'Begin at spawn. Up and Left both leave the runner on the already seen cell 0.'},
 {focus:['right','down'],reveal:{right:'1 beat',down:'1 beat'},caption:'The first expansion puts cells 1 and 3 in the queue. They are both one step from spawn.'},
 {focus:['exit'],reveal:{exit:'2 beats · win'},caption:'Cell 1 adds the exit. Cell 3 adds nothing new. When the exit reaches the front, two is the shortest distance.'}
 ]}
```

One detail makes this a puzzle solver. A runner can return to the same cell **after parking a crate on a plate**. That new world can open a route the old world could not. Remember the runner address and all crate addresses. Sort the crate cells in a copy so the same physical arrangement has one key. A tick number would give every bump a new key. With a solo runner, waiting repeats the same layout and door state.

### A name for a physical arrangement

Array order belongs to the code that created a world. It might tell us nothing about the room. Try these two lists of crate cells. Both describe the same two occupied squares.

```js trace
const a = [12, 3];
const b = [3, 12];
console.log(a.slice().sort());
const order = list => list.slice().sort((x, y) => x - y);
console.log(order(a).join(','), order(b).join(','));
console.log(a);
```

The default `sort()` compares the text forms of the numbers. An explicit numeric comparison keeps addresses in room order. Either consistent order could serve as a key, but sorting the original list changes the very state the search is investigating. Use the last log to check whether your helper left it alone.

A win exactly at the budget still counts. Running out of worlds inside the budget proves only that no solo runner can escape **within that limit**. It cannot tell you whether two runners can. For that, provide a real winning tape and live track. Puzzle designers call a concrete example that establishes a claim a *witness*.

Test a tiny solver on a corridor. The crate starts immediately to the right of the runner. Chase the **Runner only** search until its queue is empty, then change the key and repeat. Find the second visit to cell 4.

```viz witness
{}
```

```quiz
Q: The solver puts two worlds in the same bucket because the runner is in cell 14 in both. One has a crate on a and the other does not. What can go wrong?
- [ ] It reports every route one beat too short
- [ ] Nothing, because the actor has the same four possible commands
- [x] It can discard the only world from which the door can be crossed
> The crate layout changes which movements work. It belongs in the visited key.
```

Draw your room on paper. Trace one pressure plate, the route to its door, and the turn the live runner can enter. When the checker reports a solo shortcut, use its distance as a clue about where to look.
