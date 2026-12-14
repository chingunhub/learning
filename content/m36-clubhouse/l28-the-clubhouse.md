---
title: "The message arrived. The receipt didn’t."
minutes: 16
---

You send “Good game”. It appears in the other window. Before the success message reaches yours, something goes wrong.

Did the server accept it? From your side there are two possibilities. It could have been the message that went missing, or the reply. The user sees exactly the same thing either way.

## Remember a question you've answered

Give each send a request key. When the player tries **that same post** again, reuse its key. The server can now reply with the original post ID instead of appending a second message.

```viz receiptLab
{}
```

Try a missing receipt with a sticker. Watch both the scrollback and the budget. Did you spend a second token just to find out that the first send worked?

## Order has consequences

One player's first key could equal another player's first key. And the same player can be looking at a different room now. Use **three fields** for your lookup.

```js trace
const receipts = new Map();
for (const [room, player, key] of [[1, 2, 3], [1, 2, 3], [1, 3, 3], [2, 2, 3]]) {
  const slot = JSON.stringify([room, player, key]);
  if (!receipts.has(slot)) receipts.set(slot, receipts.size + 1);
  console.log(slot, receipts.get(slot));
}
```

The second attempt should get the original receipt. The next two should get their own. Remove the room from the lookup. Which player just got an answer from a different conversation?

First check the server still recognises the player and conversation. A retry after leaving the room mustn't post to a new audience. Once these checks pass, a receipt we've already saved can go straight back. No validation or charge is needed to tell someone about an earlier success.

New posts still need a mute check, a valid body and a budget. Only a successful append earns a receipt. A temporary refusal mustn't be remembered forever.

## Put a boundary around the promise

Our server remembers the last 24 successes for each sender while this build is running. That's **bounded deduplication**. After the oldest receipt is forgotten, reusing its key could append another post. Restarting the server clears this memory too. Never use this short classroom history as a guarantee for a permanent transaction.

The preview lets you deliberately skip a receipt. That's a useful kind of test. You already know how to create the exact failure you're trying to fix.

```quiz
Q: A new post was refused because the player needed to wait 300 ms. They try the same key again one second later. What happens?
- [x] Check it as a new attempt because there was no saved post
- [ ] Return the old refusal forever
- [ ] Append it without checking the budget
> We remember only successful writes. A refusal can be temporary and a later request still needs every normal check.
```

## Take the game around the block

1. Sign in with different practice names. Send a sticker with **Miss a receipt** checked. Retry and count the copies.
2. Challenge the other player. Use Crossfire. Send four, cancel four, cut a link and return.
3. Finish the game. Open the replay and drop one input from the tape. Follow the difference across the two wells.
4. Go back, check Ranked in both windows and play again. Find the new result under League.

At the beginning of Blockfall, a single square had to land at the right coordinate. Now two independent browsers can disagree about the future and still converge on the same match.

After the drill passes, **Play & save** gives you a local project. It includes your JavaScript and the Node server. Extract it, install its packages with `npm install` and use `npm run serve` to play on this computer. The download starts with an empty league. Keep this teaching server on the loopback address and run only code you trust.

```checkpoint
Q: The server accepted a message containing angle brackets. How can the reader show exactly what the player wrote?
L: m36/l24-room-chat
- [x] Assign it as text in the message element
- [ ] Interpret the player's text as HTML
- [ ] Take the sender's name from the message body
> Chat contains player text. The server supplies identity, and the reader uses a text node.
---
Q: The bucket is empty. A post is refused after 1499 ms. How long until the next post can succeed if nothing else is sent?
L: m36/l25-room-to-breathe
- [x] One millisecond
- [ ] Another 1500 ms
- [ ] Until the player reconnects
> A refused post spends no credit. The next millisecond brings the balance to one post.
---
Q: A sticker was posted, but its receipt vanished. The client retries the same key in the same room inside the retention window. What should the server send?
L: m36/l28-the-clubhouse
- [x] The original receipt without charging again
- [ ] A second sticker with the old timestamp
- [ ] A new key and another charge
> A retry names the same request. Confirm the current audience, then reuse the receipt before any new side effect.
```
