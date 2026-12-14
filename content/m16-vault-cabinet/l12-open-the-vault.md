---
title: "Open the replay cabinet"
minutes: 12
---

Receiving is a crate puzzle. Borrowed Time asks you to become your own doorman. Crossing Hour asks one echo to keep two appointments. Freight Lift makes a crate and an echo do different jobs. Twin Locks needs two echoes at once. The last vault is the one you built and verified in the workshop.

A campaign gives those rooms an order and players a reason to revisit them. Keep three things apart in your state. The current room index identifies the blueprint. The current session holds a run, which a player may abandon. The cabinet holds each room's best **finished** recording and can unlock later rooms.

## Compare two escapes

Try the scoring rules on a four-cell corridor, `@..E`, with two echo slots. The final three Rights reach the exit in each run.

| Sealed tapes | Live track | Cabinet decision |
| --- | --- | --- |
| `['LLL']` | `'...RRR'` | First win. One echo and nine beats. |
| `['LL']` | `'...RRR'` | Replaces it. One echo and eight beats. |
| `['.', '.']` | `'..RRR'` | Keep the previous win. This run uses two echoes and seven beats. |

Count beats spent recording **every** echo as well as playing the live route. Preserve the earlier recording on an exact tie.

### What was spent before this run?

An escape looks fast if you only count the final walk. `reduce` carries a value from one entry to the next. Here it starts with the live length and makes a visit to each sealed tape. Predict what the accumulator will hold on the second visit.

```js trace
const tapes = ['LL', '.R.'];
const live = 'RR';
const cost = tapes.reduce((total, tape) => total + tape.length, live.length);
console.log(tapes.length, cost);
```

Now try an empty array. With no visits at all, the starting value becomes the answer. This is why providing that second argument makes a solo escape work naturally. The other part of the score, how many echoes you needed, remains separate.

A saved cabinet contains room IDs mapped to replay strings. On launch, check each entry against the corresponding room's current blueprint. A changed workshop layout can make yesterday's winning recording finish in the wrong place. Only a replay which still wins earns a cabinet entry and its score.

Try a faster run that uses more echoes, then change which rooms have saved wins. These are separate tests. The first compares recordings for one room. The second asks which rooms a returning player may enter.

```viz cabinet
{}
```

```quiz
Q: Your best uses one echo and ten total beats. You finish with one echo and nine. When you restart the level, what should survive?
- [ ] The winning board positions as your next starting room
- [x] The new nine-beat recording and the rooms it unlocked
- [ ] Both recordings because their echo counts tie
> Restart creates a fresh playable session. The cabinet keeps the better recording using total beats as the tiebreaker.
```

Play the room once, choose **Watch best**, and step through its last walk. Return to the game, restart, and try shaving off one recorded beat. You can issue the commands with the buttons or the keyboard. Arrows or WASD move, Space waits, Z seals an echo, Backspace undoes, and R restarts.

## Two scores to chase

Try **Borrowed Time** with one echo and nine total recorded beats. The plate is three steps from spawn. Work out the earliest beat on which the live runner can enter A, then account for the rest of the walk to E.

In **Twin Locks**, aim for two echoes and fifteen total beats. Before recording either one, write down which beat the live runner will enter the door. Compare your prediction with the white cursor in **Watch best**. A run that wastes a beat in either sealed tape will show up in the cabinet score.

## Sign off the cabinet

```checkpoint
Q: A file says the room was won and contains an empty live track. How does a loader determine the actual win?
L: m16/l10-bottle-a-run
- [ ] Trust the saved flag if the version matches
- [ ] Count how many tapes were sealed
- [x] Rebuild the world from the room and recorded commands
> Victory follows the final live position after legal playback.
---
Q: A solver finds no solo solution in eight beats and a witness wins with an echo. What has the designer established?
L: m16/l11-design-a-vault
- [ ] No player could ever solve the room alone at any budget
- [x] Within eight beats an echo is necessary and a winning run exists
- [ ] The witness is the shortest possible echo solution
> The solo search is bounded. The recording establishes that at least one cooperative solution works.
---
Q: Two runs have one echo each. Their sealed and live lengths are (4, 6) and (2, 7). Which belongs in the cabinet?
L: m16/l12-open-the-vault
- [x] The second, with nine recorded beats
- [ ] The first, with the shorter live track
- [ ] Whichever was most recently loaded
> The score counts the cost of making the echo as well as the final walk.
```
