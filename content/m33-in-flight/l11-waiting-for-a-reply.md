---
title: "How many keys can fly at once?"
minutes: 12
---

You just pressed left twice and dropped. One picture comes back. The server has **received** three keys, but its board shows only the first move.

Which keys do we still need?

## Three numbers, two jobs

We already keep `last` and `ack` in the server's inbox. Make the browser keep its own copies as well as `serial`, the highest number it has assigned.

- Through `ack`, the game used the key. Forget it.
- Above `ack` and through `last`, it's safe inside the server. Keep a copy to draw with, but stop sending it.
- Above `last`, we still need evidence that the server has it.

```viz sendWindow
{}
```

Send a batch bigger than the mailbox. Try receiving everything you can and **only** receiving. How many extra keys can cross? Now play one.

## Give the server room

If the last key *played* is #30, a mailbox with twelve slots can hold up to #42. This limit travels with the acknowledgements. We call it a **sliding window**.

```js trace
const ack = 30;
const edge = ack + 12;
const batch = [{ seq: 41 }, { seq: 42 }, { seq: 43 }];
for (const command of batch) {
  if (command.seq > edge) break;
  console.log("Send", command.seq);
}
```

Change `ack` by one. Did the far edge move by one key or a whole batch?

What if `send` can't take #34? Stop. Pushing #35 first will only produce a refusal at the other end. Record the send time only on success. At time zero, `0` is a perfectly real timestamp.

## Why bother trying twice?

On a working WebSocket the bytes travel in order. Our application can still refuse an input. For example, we can fill a queue. To make this easy to test, the drill allows a second try after 800 ms without a receipt. Use the **same sequence number**. A duplicate cannot earn a second move because of the previous drill.

Let's also cap the local copy at 64 keys. A minute of piled-up commands after a stalled connection would be no fun to play. The preview cuts a stuck link if even the release of a direction won't fit. Later we'll make the server handle that case.

```quiz
Q: You've numbered keys up to 17. The server reports last 15 and ack 13. Which keys are still useful for drawing?
- [ ] Only 16 and 17
- [x] 14 through 17
- [ ] 13 through 15
> The picture already contains #13. It tells us that #14 and #15 reached the server, but neither has changed this picture.
```

In **Play**, slide Network up to 400 ms each way. Move, let go, then drop. Watch **Received** and **Applied** catch up. We have the list we need to fix how heavy that movement feels.
