---
title: "What changed while you were waiting?"
minutes: 17
---

The browser knows how to sign. The server knows how to check. There's still a surprisingly easy way to give one name to two players.

Open two windows. Both ask whether **Lake** is available. It is. The first sends its proof. While Node waits for the result of verification, the second sends a proof of its own.

## JavaScript doesn't stop at await

This looks reasonable at first.

Both proofs pass. Even a promise that's already resolved makes the rest of its function wait. Watch how far the second call can get during that gap.

```js trace
const players = new Map();
async function claim(name, profile) {
  if (!players.has(name)) {
    const valid = await Promise.resolve(true);
    if (valid) players.set(name, profile);
  }
}
const a = claim("perfect", "first");
const b = claim("perfect", "second");
await Promise.all([a, b]);
console.log(players.get("perfect"));
```

In **Step through → Calls**, select `claim #1` and press **Next** until you see **Resume**. Before pressing it, look at `claim #2`. Has the second call already checked the name? The stripes mark the steps the first call spent waiting. Use the bottom arrow to watch the calls interleave or **Resume** to go straight back to the first one.

Insert an extra `!players.has(name)` check just before the write. Does the first successful registration survive?

Run the experiment in both orders. Each signature can be valid for its own key. That's a different question from whether this key should own this name.

```viz doubleClaim
{}
```

Move the **deciding read** to the other side of the wait. Look up the name again just before writing it. If it now exists, only the same public key can return to it. In our one-process exercise we can keep that final lookup and write together with no `await` between them.

## A second race in the same window

A player might begin a new request or disconnect before we finish. Each request is its own object in a Map keyed by connection. Hold on to that object while checking the signature.

```js
if (requests.get(id) !== request) return null;
```

That comparison asks whether the old job still owns its place, just like the generation check in our retry timer. A `busy` flag on the request stops two signatures for the same nonce from going through at once.

Check the deadline **after** verification, too. Our 30 seconds are a deadline for finishing.

## Which data survives?

The browser uses [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB) to keep the pair for this practice name. The browser can [store a CryptoKey using structured cloning](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Structured_clone_algorithm). Read `keybag.js` to see how it checks twice when two tabs both find an empty slot.

Node keeps public keys and scores. The preview's `host.save` writes the league to a local file. Reopening the same drill in the same learning run loads it. Other drills, separate runs and newly downloaded projects get their own tables. A new computer won't have this browser's practice key. If you clear site storage you'll need another name.

```quiz
Q: A player disconnects while their proof is being checked. The signature is valid. What should the old callback do?
- [ ] Create a profile before looking at the connection
- [x] Return without writing because the request was removed
- [ ] Look up the next connection with the same name
> A proof belongs to one request on one connection. Check the same request object is still current before making a change.
```

Open **League** in the preview. Sign in with a made-up handle, close the panel, then open it again and sign out. Return using the same letters in different case. Check the name you get back. Try signing into that profile from a second window while you're already using it.
