---
title: "How much does a move send?"
minutes: 13
---

A spectacular move hits the score counter for a thousand points. How many rows should appear on the *other* board?

Let's avoid a shortcut that will make battles unfair. Our points already include a level multiplier. Two players who make the same move at different levels can earn different scores. We want their attacks to match.

## Build a receipt

The old game already knows whether a spin was full or mini, how many lines disappeared, and how many hard clears are linked. We'll turn its landing note into a small receipt. It explains where the attack came from.

Try an ordinary single, a full spin double and a perfect clear. Increase the previous B2B count one step at a time. Which clear actually **spends** the chain?

```viz power
{}
```

## Three separate amounts

1. **Base** depends on this action. An ordinary single starts at zero. Two, three and four lines start at 1, 2 and 4. A full spin starts at twice the line count. A mini starts from the ordinary value plus one. A difficult clear that keeps B2B going gets another one.
2. **Extra** depends on the length of the combo. Count the links **between** clears. A run of five clears has four links. Each link adds a quarter of the base. Round the sum of those quarters down once. Ordinary singles need a little table of their own because multiplying zero gives zero.
3. **Charge** pays out a large B2B streak when a regular clear breaks it. With at least four difficult clears stored, the broken length becomes a one-off attack.

These are the rules we'll use in Blockfall's arena. A balance change takes one function and a new set of examples.

### Where did my bonus go?

Suppose each link is worth three quarters of a row. The scoreboard only shows integers. Is it safe to round each link as we go?

```js trace
const base = 3;
let saved = 0;
for (let link = 1; link <= 4; link++) {
  saved += base / 4;
  const early = link * Math.floor(base / 4);
  console.log(link, early, Math.floor(saved));
}
```

Try a base of 4. A test suite made entirely of four-line clears would have missed this bug.

## The empty board

A perfect clear is worth ten **instead of** the usual base and combo calculation. It can still release stored charge. A quiet lock can never send anything. It ends the combo, but doesn't spend the B2B streak.

```quiz
Q: A full T double takes the chain from one to two and the combo from four to five. How much goes out before cancellation?
- [ ] 8
- [x] 10
- [ ] 12
> Four for the spin and one for maintaining B2B make five. Four combo links add five more.
```

Notice that we haven't picked a target yet. The next problem is what to do with an attack when someone has already sent rows our way.
