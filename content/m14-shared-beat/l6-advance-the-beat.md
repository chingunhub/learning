---
title: "One beat from start to finish"
minutes: 9
---

Borrowed Time puts a door immediately to the right of the runner. For this experiment, an echo starts one step to the right of a pressure plate. You press Right while the echo steps Left. Does the runner make it through?

| Beat | Plate at the start | Echo action | Live result |
| --- | --- | --- | --- |
| 1 | Empty | Steps onto a | Bumps the closed A |
| 2 | Covered | Waits or bumps the wall | Steps into A |
| 3 | Covered | Steps away from a | Can move on |

The plate's new state becomes visible immediately **after** a beat. Movement permission for that beat came from the **start**. A runner already inside a door can leave even after it closes. You implemented this when `destination` checked the cell the runner was entering.

```viz-grid
{theme:'vault',title:'Two right presses at the gate',size:27,steps:[
 {rows:['#ae.@A.E#'],caption:'Beat 0. The echo (e) is next to a. Your runner (@) is next to A.'},
 {rows:['#e..@A.E#'],mark:[[0,1],[0,5]],caption:'Beat 1. You both pressed toward your targets. The echo arrived on a. You bumped A because it was closed at the start.'},
 {rows:['#e...@.E#'],mark:[[0,5]],caption:'Beat 2. The echo stayed on its plate. This Right entered the doorway.'}
]}
```

The **A in use** display holds the previous signal until the next sampling step. Find the instant when the echo is standing on the plate but that saved value is still false.

```viz phase
{}
```

## Turn your small functions into a clock

At beat zero, all actors share the spawn cell. The oldest echo has index zero and the live runner is always last. Crates start where the blueprint put them.

For one beat, sample `openChannels`, gather one `propose` per actor, then call `resolve` once on the complete list. Increase the tick even if everybody waited or bumped a wall. Finally, check whether the live actor reached the exit. A winning world stays frozen so a held key cannot make the runner walk off again.

```quiz
Q: The oldest echo reaches E while the live runner is still on a. What happens to the clock?
- [x] It keeps advancing when another command arrives
- [ ] It freezes because someone is on the exit
- [ ] The game moves the live runner to E too
> Only the final actor in the array can complete the room.
```

Press Right twice in the drill and read the door status after each press. Try changing the echo's input before the second beat.

### Does your code remember an answer or a question?

A function can keep access to a variable. That makes it tempting to pass a little `isOpen` function everywhere. But a function that reads today's value can give a different answer halfway through a beat.

```js trace
let covered = false;
const readNow = () => covered;
const atStart = readNow();
covered = true;
console.log(atStart, readNow());
```

`atStart` holds one Boolean. The function reads the variable all over again. Decide which one each runner is allowed to see this beat. Then reason through the reverse case, with an echo leaving a plate just as someone else tries to enter the door.

## Predict a whole beat

```checkpoint
Q: A room has two a plates. Two actors share one plate and the other is empty. Does A open?
L: m14/l4-wire-the-plates
- [ ] Yes, because there are at least two actors
- [ ] Only if the actors are both echoes
- [x] No, the second plate still needs a weight
> Coverage is checked per address. Two weights on one plate leave the other empty.
---
Q: Two crates aim for one free cell. A walker also wants that cell. Who arrives?
L: m14/l5-settle-the-pushes
- [x] The walker alone
- [ ] The first crate in the blueprint
- [ ] All three because the proposals were legal
> The crate claims cancel, so there is no successful box landing to block the walker.
---
Q: An echo steps off a while the live runner enters A. The plate was occupied at the start. Where does the runner finish?
L: m14/l6-advance-the-beat
- [ ] Before the door, because the plate is now empty
- [x] In A, because entry used the starting snapshot
- [ ] Back at spawn
> The door can close around someone who has already been admitted this beat.
```
