---
title: "Propose a push"
minutes: 9
---

An actor pushing a crate appears to make one move, but two objects change position. If the actor moves first and the crate then hits a wall, the actor ends up inside the crate. Before writing either position, work out whether both moves can happen.

```viz-grid
{theme:'vault',title:'Try the push before committing it',size:28,boards:[
 {title:'Before',rows:['@$.E']},{title:'Accepted',rows:['.@$E']},{title:'Blocked',rows:['@$#E']}
]}
```

## Ask twice

First ask `destination` where the actor could step on the terrain. A clear neighboring cell is a walk. If it contains a crate, ask the same question again from the crate's cell, in the same direction, with the same open doors. A wall or closed door beyond the box refuses the whole proposal.

The freight rules are small enough to remember. An actor pushes one crate. A second crate or an actor already in the landing cell blocks the push. Two actors can walk onto the same floor cell. That last rule is what will let a new runner and an echo start together.

Put an obstacle just beyond the crate. Follow one press all the way from the first question to the commit. The small numbers are cell addresses.

```viz proposal
{}
```

## Give the decision a shape

A proposal says where the actor started, where it intends to finish, and whether a box would move. For the left-hand picture above, the record is `{ from: 0, to: 1, push: { from: 1, to: 2 } }`. Nothing in the room has moved yet. A later exercise will gather several records before deciding which can actually happen.

### A bump, a walk and a push

A walker and a pusher can both finish on cell 1. If we only kept the new actor address, we'd lose an important part of the move. Step through these three possible plans and find the first field where the last two differ.

```js trace
const attempts = [
  { from: 0, to: 0, push: null },
  { from: 0, to: 1, push: null },
  { from: 0, to: 1, push: { from: 1, to: 2 } },
];
for (const plan of attempts) {
  const moved = plan.to !== plan.from;
  console.log(moved, plan.push?.to);
}
```

With `plan.push?.to`, JavaScript checks whether the push exists before looking inside it. A plain walk produces `undefined` for the second value. A push to address zero still gives a perfectly good number. Try a push towards the left edge and check that zero survives.

```quiz
Q: A second actor stands beyond the crate and intends to leave this beat. Can you propose pushing the crate into that actor's cell?
- [x] No. That destination was occupied at the start of the beat.
- [ ] Yes, if your actor is processed last
- [ ] Yes, because actors may share cells with crates
> All actors read the same starting positions. Only walkers can share floor with another actor.
```

In the preview, push the crate once. The status line reports the crate's old and new addresses. Which of those two addresses now belongs to the runner? Try a second push against the wall.

## Check the floor plan

```checkpoint
Q: In a five-column room a crate in cell 8 rolls away. Which cell belongs to its underlying floor?
L: m13/l1-read-the-room
- [ ] Cell 3, one row up
- [x] Cell 8, row 1 and column 3
- [ ] A new cell at the end of the array
> Terrain keeps its address. Removing a crate from the overlay reveals the original floor.
---
Q: A runner is at the right edge of an unbordered row. Why can Right still be blocked if cell + 1 is valid?
L: m13/l2-take-a-step
- [x] That address can be the first cell of the next row
- [ ] Right can only move into a door
- [ ] The address must be a multiple of the width
> The two-dimensional column check prevents wrapping.
---
Q: Two actors start together behind one crate. What must the first proposal do to the starting board?
L: m13/l3-push-a-crate
- [ ] Move the crate to reserve its landing
- [ ] Remove both actors from their cell
- [x] Leave all positions intact for the other proposal
> A proposal describes a possible move. The next actor must see the same room.
```
