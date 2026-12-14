---
title: "Bottle a run as text"
minutes: 10
---

Send another player four pieces of information and they can watch exactly what you did. Which version of the rules? Which room? Which walks were sealed? What did the live runner press? The room already knows the starting positions, and the game knows how time advances.

```json
{"v":1,"level":"borrowed-time","tapes":["LLL"],"track":"RR"}
```

That partial recording is a perfectly good save. Loading it should leave the player free to continue after two live beats. Actor positions, open doors, a score, and a victory flag are all facts you can recompute.

## Four ways to read a file

Valid JSON can describe a number, a list, an object or even the single value `null`. Parsing tells us whether the text can be read. Look for the first case where it succeeds but there's still no usable recording.

```js trace
for (const text of ['{', 'null', '{"track":5}', '{"track":"RL"}']) {
  try {
    const decoded = JSON.parse(text);
    console.log(typeof decoded?.track);
  } catch {
    console.log('Unreadable text');
  }
}
```

Next try `{"track":"RX"}`. That last letter passes a string check. Only the game can tell you whether it's a legal button. These are different layers of validation. Decide which one should catch each failure before writing the loader.

## Could this history have happened?

First check the envelope. The version and room ID must match. The tapes must fit the room's echo slots and each string must fit its beat budget. A sealed tape must contain at least one command. A live track can be empty.

Then play what the file describes. Suppose a live run reaches the exit on its fourth letter and the file contains a fifth letter. The controls would have frozen after letter four. Likewise, a tape that won could never have been sealed. Even a file containing only legal button letters can describe an impossible recording.

Edit a save directly. Try the **After win** example. Every input is a legal character, and all seven inputs fit. Find the first beat that the game could never have recorded.

```viz codec
{}
```

```quiz
Q: A replay has the correct room, legal letters, and a sealed tape that wins. What should loading it do?
- [ ] Accept it because all input letters are legal
- [x] Refuse it because the controls never seal a winning track
- [ ] Start the live runner at the exit
> Replaying the tape reveals a rule violation that checking its characters cannot detect.
```

In the drill, export a short run, take another step, then load the earlier text. Try changing the room ID in the text. What happened to the session you were playing?
