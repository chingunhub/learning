---
title: "Keep the move or change it?"
minutes: 10
---

A gold mark at frame 31 is the first lock in Stack study. Stop on the mark and the next piece is already falling. Step back one frame and the old one is still yours.

That single step changes what the player can rescue.

## Decide which side owns a frame

At frame 30 you can keep the first thirty steps and throw away the rest. The next new move can happen on frame 31. Call the result a **branch**. The old tape keeps playing to its original end.

Try the cut below. Bring the cursor right onto a command. Make a second take with a different ending, then move the cut one step earlier. Which keys do the two paths have in common?

```viz replay-second-take
{}
```

In this lab a frame number always describes a **completed** step. Both the viewer and the editor must use the same convention. Otherwise a piece can jump the moment you take control.

## A new array can still share a move

`filter` is good at choosing which entries to keep. What about the objects inside the resulting list?

```js trace
const marks = [{ frame: 2, key: 'L' }, { frame: 6, key: 'X' }];
const early = marks.filter(mark => mark.frame <= 2);
console.log(marks === early);
console.log(marks[0] === early[0]);
early[0].key = 'R';
console.log(marks[0].key);
```

Notice the two equality checks. They ask different questions. The first checks the lists. The second checks the event that both lists point at. Mutating that event also rewrites the history you're trying to learn from.

Choose a place to make an independent copy. Try the trace again with `structuredClone(marks)` at the start of the second line.

```quiz
Q: You cut immediately after frame 6. A hard drop sits on frame 6. What belongs in the branch?
- [ ] All moves through 5
- [x] All moves through 6, including that drop
- [ ] The entire old tape with a new display title
> The picture shown at 6 already includes the lock. The next new input can happen at 7.
```

## Change just one key

Sometimes you want to keep every later command. Imagine removing the last turn from a spin while letting the original drop arrive on schedule. You'll learn exactly what the turn contributed.

An edit at frame 4 can replace a command, erase it, or put a move into a quiet step. Remove the old event first. When adding a replacement, leave the list ordered by frame. Remember that JavaScript's default sort treats numbers as text. Try sorting `[2, 11, 5]` on paper both ways. A numeric comparator can return `a.frame - b.frame`.

This time the duration stays fixed. Your new first move may make every later input useless. Let the engine tell you.

In the drill take over just before the first X. Then select **Original** and step through the same moment. You should have two playable answers to one decision.
