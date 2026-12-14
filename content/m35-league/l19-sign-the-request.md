---
title: "A practice name with a signature"
minutes: 16
---

Yesterday the player called Perfect won five matches. Today someone types Perfect into a new window. Should the league show five wins?

A seat ticket was enough for a short disconnect. Now we want evidence that lasts **between** games. Let's build a tiny local league. Use invented names. There's no need for an email, a password or an external service.

## Two keys for one player

The browser can ask [Web Crypto](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/generateKey) for a pair of keys. The **private** half signs a message. The **public** half lets someone else check the signature.

```js
const pair = await crypto.subtle.generateKey(
  { name: 'ECDSA', namedCurve: 'P-256' },
  false,
  ['sign', 'verify']
);
```

Here `false` makes the private half non-extractable through the key export API. The public half can still be exported. The math is the browser's job. Our job is to decide what gets signed, which key the server trusts, and when it will accept the result.

## Sign a specific request

If we sign just the word Perfect, the same proof could work tomorrow. So the server gives us a fresh random challenge, also called a **nonce**. Include that in the message too.

Try the real browser API below. It generates a throwaway pair when you choose Sign. No key is saved by this experiment.

```viz byteSignature
{}
```

Both sides need exactly the same bytes. Joining strings by hand is risky here. Are `['ab','c']` and `['a','bc']` the same request? Use JSON for the boundaries, a fixed label to say what this signature is for, and `TextEncoder` to turn that string into UTF-8 bytes.

### Point to the byte

The two requests give the same joined string. Step through their encoded arrays and find the first byte that distinguishes the requests.

```js trace
const encoder = new TextEncoder();
for (const fields of [["ab", "c"], ["a", "bc"]]) {
  const joined = fields.join("");
  const framed = JSON.stringify(fields);
  const bytes = encoder.encode(framed);
  console.log(joined, framed, [...bytes]);
}
```

Try a name with an accented letter. Does this produce a single byte for every character?

## A useful kind of waiting

```js
const signature = await crypto.subtle.sign(method, key, bytes);
```

[Signing](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/sign) and [verification](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/verify) both return promises. Await the result **inside** a try block if you want its catch to handle a rejected promise.

What does the caller do while it waits? Predict the order of these three messages. This example stands in for a slow signature with a promise that already has its answer.

```js trace
const events = [];
async function send() {
  events.push('asked for a signature');
  const proof = await Promise.resolve('signed');
  events.push(proof);
}
const job = send();
events.push('back in the caller');
await job;
console.log(events);
```

Open **Calls**. The stripes on `send #1` stretch across the steps where the caller gets a turn. Follow **Next** to the wait, then use **Resume**. Which message is already in the array? Try taking out the first `await`. Check what ends up in `proof` before you look at the log.

Our socket uses text, so the drill supplies helpers to represent the bytes in Base64. Anyone can decode that encoding. Only public values and signatures are supposed to go over this connection.

```quiz
Q: Which of these can we send to Node to let it check a request?
- [ ] The private signing key and a name
- [x] A public key at registration and a signature over this challenge
- [ ] The result true from a check in the browser
> Node needs to do the check itself. Later requests must match the public key it saved for that name.
```

In Play, open **Signature lab**. Sign once, verify, change the name and verify again. Restore the original name without signing again. Now change only the key.

This is a local programming exercise. A script on this origin can still ask the browser to *use* a stored key. The class doesn't implement device transfer, recovery or production authentication.
