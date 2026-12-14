---
title: "Play that person again"
minutes: 12
---

The directory says Master is available. You click Challenge. By the time Master clicks Accept, you may have joined another room.

Availability belongs to a moment in time. An invitation needs **two** decisions. Can we offer this match now? Can we still start it later?

## An invitation is a record

Give the request a random ID. Keep both identities and a deadline on the server. Only the two participants see the offer. When the recipient presses a button, the browser returns the offer ID and a boolean. The socket supplies the identity of the person pressing it.

```js
{ kind: 'answer', key, yes: true }
```

Why not send both player names with the answer? Because the server already knows exactly who was invited and who sent it.

```viz duelOffer
{}
```

Give one player two offers. Answer as the wrong person. Then join a game through one of the offers. What should the other sender see?

## Spend the right request

If an unrelated socket sends a decline, do nothing. The recipient still gets to decide.

If the right person declines or accepts, remove that request. If they accept and **both** are free, remove every other invitation touching either player. This closes the door on a second acceptance arriving in the next message.

Today's policy allows several incoming offers but only one outgoing offer. A crossed challenge back to the sender is also unnecessary. Accept their invitation instead.

### Nobody can play two matches at once

A and B just accepted. This cleanup still lets one player receive another challenge. Identify the leftover offer before you change the predicate.

```js trace
const offers = [["A", "B"], ["C", "A"], ["D", "E"], ["B", "E"]];
const playing = new Set(["A", "B"]);
const keep = offers.filter(([from, to]) => !playing.has(from));
console.log(keep);
```

Check both ends. D and E should still have a choice.

## Reuse the lobby

`requests.js` translates the accepted pair into two arrivals with the same private code outside the public code alphabet. Our ordinary queue will match those two. The rest of the lobby code works as before, including the confirmation of rules.

A direct challenge is casual. The league counts only its own rated queue. This also gives us a place to try a Zone match with a particular player.

```quiz
Q: Perfect accepted an invitation, but the challenger has already joined a public queue. What should the server do?
- [ ] Pull them out of the queue without asking
- [ ] Let them occupy both places
- [x] Consume this invitation without making a room
> Re-check availability when the recipient answers. The original offer was an observation made earlier.
```

Open two windows and sign in under different names. Use **Find player**, choose **Challenge** and try declining. Offer again and accept. Try waiting twenty seconds before answering instead.
