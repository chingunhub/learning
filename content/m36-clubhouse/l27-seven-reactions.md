---
title: "Seven reactions, one small ID"
minutes: 10
---

You just emptied the well. Three seconds later a tiny, deliriously happy Perfect turns up in the other window. What went down the wire?

One short ID.

## Send a choice

Each window already has the code to draw the mascots. A sticker can be an entry in a shared table.

```js
{ id: 'empty', face: 'perfect', mood: 'bliss', label: 'Spotless!' }
```

What belongs in the message? The **ID**. A sender doesn't need to provide a picture, a URL, drawing instructions or even a caption. The other player can choose how much motion to see.

```viz reactionDesk
{}
```

Try selecting a sticker with reduced motion. Change the last move and see how the suggested sticker changes. Should a fast perfect clear suggest Speed Demon or Perfect? That's a decision about priority.

## Make the variants obvious

Every chat body has a `type` field. This is a **tagged union**. Read that field first, then you know which other data is relevant.

```js
{ type: 'text', text: 'Good game' }
{ type: 'sticker', id: 'gg' }
```

Keep the existing text check. For a sticker, require a known ID. Return a **fresh** object containing just the fields you meant to support. The existing feed, rate limit and report logic can then handle either variant.

### One message, two readers

An older browser might receive an ID added after it shipped. How does it distinguish literal text from an unknown reaction?

```js trace
const chat = [
  { type: "text", text: "gg" },
  { type: "sticker", id: "gg" },
  { type: "sticker", id: "unknown" }
];
const labels = { gg: "Good game!" };
for (const body of chat) {
  if (body.type === "text") console.log(body.text);
  else console.log(labels[body.id] ?? "Sticker unavailable");
}
```

Add a label for the third sticker. Which part of the message would have to change on the wire?

## Suggest with restraint

A suggestion in this game is only an outline around one button. No post should leave your window just because a game ended. We give a perfect clear first choice, then a spin, then a long combo, then speed. Without a standout event, the result is enough.

```quiz
Q: Someone sends a valid sticker ID with a replacement caption and a picture URL. What reaches the other window?
- [ ] The caption and URL because the ID was valid
- [x] Only the sticker type and its ID
- [ ] A screenshot of the sending window
> The local table owns the picture and description. The accepted message can stay very small.
```

Open **Chat** on two signed-in players. Choose a face and see how it reacts. Finish a duel, then open the room chat before leaving the result. Inspect the suggested reply. Try **Setup → Reduce motion** in just one window.
