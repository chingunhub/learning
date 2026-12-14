---
title: "The last input matters"
minutes: 12
---

Look at the last two rows of this well. Drop an S into the gap. You can do that two different ways. The same four squares fill up. The same two rows disappear. One player gets more points.

Before you read on, pick a route. Which one do you think earns the spin?

```viz evidence
{}
```

## An old promise

In **Code a CPU opponent** you searched for reachable positions. You kept one representative for each set of occupied cells. If you only wanted to know what the next board looked like, that was a beautiful saving.

Now an opponent gets something extra for **how** it got there. The four squares can't answer that question. Which extra information would you carry?

This course starts a new project. The `engine/` folder holds the finished rules from Build Blockfall. The `cpu/` folder holds the first CPU's tools. Both are yours to read. You can start here with an empty progress record. Everything new goes in `src/`.

## Ask the rules what changed

Suppose the piece is one row above the floor and you press clockwise. You know what you **asked** for. You don't know whether the turn worked. It might have needed a kick. A wall might have ruled out every kick.

We can borrow the original `move` from `cpu/turn.js`. It takes a game object and one input. Give it a little object containing just what it reads, like this.

```js
const trial = { grid, piece, lockTimer: 0, lockResets: 0 };
const accepted = move(trial, 'cw');
```

Read `tryRotate` and `tryMove` in `engine/game.js`. They replace `trial.piece` when an input succeeds. They don't write into the old piece or lock it into the grid. They also leave two useful flags on the trial.

| Last movement | Turned | Kicked |
| --- | --- | --- |
| A slide or a step down | false | false |
| A rotation in place | true | false |
| A rotation that moved the box | true | true |

For a slide the engine may leave an old kick flag alone. We want our record to be unambiguous. Record a kick only if the last movement was a turn.

### The button and the outcome

Imagine a turn has just worked. The player taps Left against a wall, then moves down. Look for the first moment the game should forget the turn.

```js trace
let last = 'turn';
for (const attempt of [
  { key: 'left', accepted: false },
  { key: 'down', accepted: true },
]) {
  if (attempt.accepted) last = attempt.key;
  console.log(last);
}
```

The log of **requests** includes a rejected input. The record of **successful moves** leaves it out. You'll meet this distinction again when an online player wants to know if the server applied a key.

## Does Space count?

Drop from the top and the last **movement** was a long fall. A turn at spawn has lost its claim. Drop a piece that's already on the floor and the distance is zero. All Space is doing now is committing the position.

```quiz
Q: You kick into a slot, step down once, and hard-drop zero rows. What is the final evidence?
- [ ] Turned and kicked, because the last drop was zero
- [x] Neither, because the successful downward step was the last movement
- [ ] Turned without a kick
> A zero drop preserves the evidence it receives. The downward step had already replaced the turn.
```

## A little interpreter

Read a route like a small program. One instruction takes the previous state and produces a new one. Stop at the first refused move. The last instruction must be a single **drop**. Ask `spinKind` **before** the cells become part of the board.

Our game uses the wedge and kick rules from Build Blockfall for every shape. A piece that's tight on both sides and sealed above can earn a full spin. An open roof needs a kick to earn a mini. Later you can experiment with other rules by replacing that one question.

In the drill, make your prediction match the independent replay. Try pressing **My turn**. The **Undo** button takes back one input, so you can test exactly what the last turn was worth.
