---
title: "The board that crosses the wire"
minutes: 14
---

It's tempting to take the entire game object, call `JSON.stringify` and send it to both players fifty times a second.

Let's look at what we'd be sending first.

## Draw a line around the public state

We want both players to see the board, the active and held pieces and the next six pieces. Everyone can see how many rows are coming and when. The server alone should know the next garbage hole and the hidden part of the bag.

The game object also contains timers, functions, internal flags and private commands. A **snapshot** describes what a client should see at a moment in time. We choose the fields one by one.

```viz packWire
{}
```

## A row is a string

Instead of sending ten colour strings, make a small alphabet. A dot means air. A piece letter means its colour. A hash means garbage.

```js trace
const colors = { ".": null, T: "plum", "#": "grey" };
const row = '...TTT.###';
const cells = [...row].map(letter => colors[letter]);
console.log(cells);
```

Replace one T with a letter that's missing from the dictionary. Check the value of the decoded cell before trying to draw it.

The normal stack and the rows stored during the Zone use the same alphabet. It's compact and you can read it in a log.

This encoding assumes one canonical colour per kind of cell. A future skin can render that letter with different lighting, colours or even soap bubbles. If two letters ever use the same value in the **simulation**, this reverse lookup would lose information. We'd need to store the letter itself in each cell.

## Rebuild a pose

The falling piece has a type, rotation, row and column. The browser already knows the shape of a fresh piece. Turn that matrix clockwise as many times as the rotation number says. This reconstructs the pose without replaying old kick checks.

```quiz
Q: The server sends a pending packet with lines and at. Should it also include gap so the client can plan?
- [x] No. The players are meant to see a warning, not the future hole
- [ ] Yes, the browser must decide how much garbage to apply
> The server decides when garbage rises and where its gaps are. Once it rises, the resulting cells are public.
```

## A snapshot is a value

Copy the preview queue, the statistics and the pending records. If the next tick mutates a live object you accidentally kept, your supposed picture of the past can change.

In Play open **Seat A** below the two wells. Look at the JSON before and after a four-line clear. How much of the packet actually changed? A later optimisation could send only those changes, but a complete snapshot makes recovery especially simple.

```checkpoint
Q: A host changes the rules after the other player confirmed. What does the room need before it starts?
L: m32/l6-ready
- [x] New confirmations from both players
- [ ] Only one more message of any type
- [ ] The most recently published board
> The first confirmation belonged to a different game. Both flags must describe the current preset.
---
Q: The server received inputs 7, 8 and 9. It applied 7 and the engine is holding 8 because gravity locked a piece. What is the acknowledgement?
L: m32/l8-acks
- [x] 7
- [ ] 8
- [ ] 9
> Waiting inside the engine still means waiting. Advancing the acknowledgement would drop a key from the browser's prediction.
---
Q: A client needs to draw incoming pressure without seeing the next garbage hole. Which packet belongs in the public picture?
L: m32/l9-public
- [x] The row count and due time
- [ ] The entire live queue, hidden by CSS
- [ ] The random generator state
> The client receives everything you serialize. Publish a small record with only the fields the display needs.
```
