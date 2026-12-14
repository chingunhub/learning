---
title: "Send the run, leave the score behind"
minutes: 11
---

Your friend wants to try the move on another computer. You could send a video. They could watch the move, but they couldn't pull the playhead back and take over.

Send enough information to run the rules again.

## Choose the pieces of a file

A portable tape has a format version, the starting data, its length in frames and a list of input pairs. Here's a very short one.

```json
{"version":1,"start":{"seed":42,"puzzle":null},"frames":9,"inputs":[[2,"L"],[7,"X"]]}
```

Frame 9 is quiet. The last command arrived on 7. Every receiver should know about those last two empty steps.

The start can also carry a `rounds` field for the turn-based [CPU duel](/learn/m12/l9-play-the-cpu). The two players keep their seeded bags and hold pockets, but gravity waits. Select **Save duel** there, then **CPU duel** here to load the pair. Keep both projects in the same learning run. The demos share a separate shelf. To bring a save across, use **Copy saved duel** in the duel and **Tape file** in the replay desk. The viewer spreads the commands over a timeline and aligns each pair of drops. These times show the order of moves. The duel never measured how long each player spent thinking.

The version tells the receiver which instructions to use. If a future edition puts gravity before movement, an older run could diverge. That edition will need to support the old rules or refuse the old tape explicitly.

## Read the whole envelope

`JSON.parse` can reject damaged syntax. It will happily accept an object with a negative length or two commands for one step. Those are questions about the rules.

Try breaking the sample file below. Which changes fail to parse? Which can be read as ordinary JavaScript data but still fail as a recording?

```viz replay-carry-a-run
{}
```

Check the simple boundaries before doing expensive work. Keep this format within 100,000 characters, 6,000 frames and one event per step. This also gives the viewer an upper bound on the work behind a jump.

## Carry one fact through the loop

Once you have a valid starting point and length, check the pairs. You only need to remember the last accepted time.

```js trace
let previous = 0;
for (const frame of [2, 7, 7, 9]) {
  const follows = frame > previous;
  console.log(previous, frame, follows);
  if (!follows) break;
  previous = frame;
}
```

Try changing the second 7 to 6. Sorting these pairs on arrival would hide a broken recorder. Refusing the file makes that defect visible to the sender.

```quiz
Q: A file parses correctly. Its first pair is [0, 'L']. What should the reader do?
- [ ] Shift every command by one
- [x] Refuse it and keep the current replay
- [ ] Move the piece before the game begins
> Frame zero represents an untouched start. Quietly shifting the list changes the recording.
```

## Rebuild what you need

A cautious reader makes a fresh start object and event list from the fields it understands. A bonus `score` field has nowhere to go. The only way to earn points is to play those commands through the rules.

In the drill open **Tape file**. Try **Save JSON** and **Open JSON** for a round trip through an actual file. The preview checks what you chose before you commit to **Load tape**. For small examples, you can also paste text directly. Change the first frame to zero. A rejected import should leave the old run playable. Then change a legal key. Where does the first visible difference appear?

Next we'll make a shorter message for friends who want to **solve** your challenge without seeing the moves you used.

```checkpoint
Q: You erase the only move on frame 10 of a 40-frame recording. How long is the edited tape?
L: m40/l4-second-take
- [ ] 39 frames
- [ ] 10 frames
- [x] 40 frames
> A single-key edit leaves the timing of every later command alone.
---
Q: Two worlds look identical but their lock timers differ. What can expose the difference now?
L: m40/l5-first-change
- [x] Include the timer in the observations
- [ ] Compare only the picture
- [ ] Count the coloured cells
> An observation can include time as well as visible cells.
---
Q: The imported JSON claims a million points. Which score should the viewer show?
L: m40/l6-carry-a-run
- [ ] The claimed score
- [x] The score earned by replaying the inputs
- [ ] The larger of the two
> A validated start and legal command stream let the rules calculate the result.
```
