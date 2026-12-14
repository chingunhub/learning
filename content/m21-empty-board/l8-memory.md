---
title: "Have I already ruled this out?"
minutes: 14
---

An O on the left, then an O on the right. An O on the right, then an O on the left. If the queue, pocket and board agree, what's the point of proving the rest impossible **twice**?

A tree drawn on paper can hide the fact that two branches lead to the very same position. Storing the answer for a repeated input is called **memoization**.

## A row in one number

Colour is lovely to look at. It doesn't change where the next piece can fit. We can represent an empty square by a zero and a filled square by a one.

One bit has two values. Ten bits give us a place for each column. Let's put column 0 on the **right** of the binary number. That lets us use the column number as a shift distance.

```js trace
let mask = 0;
for (const col of [0, 3, 9, 3]) {
  mask = mask | (1 << col);
  console.log(col, mask, mask.toString(2).padStart(10, '0'));
}
```

The printed bits run high to low, so bit zero appears on the right. On our well it stands for the leftmost column. Read the last line carefully. Why doesn't setting the same bit twice count it twice?

The vertical line is bitwise OR. At each bit position, it keeps a one if **either** input has a one there. It's handy for adding a block. Setting the same bit again changes nothing.

```viz memo
{}
```

Ordinary JavaScript bitwise operations on numbers work with 32-bit integers. We're only using ten bits, one small row at a time. Trying to shift all two hundred cells into one such number would lose information.

## The most expensive bug in a cache

Imagine storing a failure under the board alone. Later you reach the same board with a T in hold. The old failure turns you away from a real answer. A cache can make a search faster by quietly making it **wrong**.

Make a key from every detail that could affect success. Include the remaining turns. A position that's impossible in one move may be simple in two. Separate consecutive numbers. Without a separator, the rows `1, 23` and `12, 3` would both read `123`.

```quiz
Q: Is it safe to ignore score in the key for this search?
- [x] Yes. The goal asks whether a legal route empties the board.
- [ ] No. Every point always changes the next piece.
- [ ] Yes, because we can also ignore hold.
> A key depends on the question. If the goal were to maximise points, the current combo might matter too.
```

## Find two routes to one failure

Here's the split board again. This time our search keeps a record of every position it has **finished** checking without finding a solution.

Choose **First hit**. Read both lists from left to right. The order changes, but the two strips of occupied columns match. There's just one O left each time. Click **First proof of failure** to visit the call whose result we're reusing.

```viz cachePaths
{}
```

Give both searches an allowance of **9**. Why does one say *Limit* while the other can say *No route*? Now raise it to 13. Count how many expansions you saved and check that the two searches agree on the answer.

On this board the queue is all O pieces and you can't hold. You can tell how many turns are left by counting gaps. That's why we can recognise a repeated position just by the pattern of blocks here. In the drill those shortcuts won't work.

## A fair experiment

Searching only straight drops is a deliberate restriction in this drill. That makes each expansion cheap enough to explore more of the tree. It will miss a finish that needs a tuck.

To isolate the effect of remembering failures, run **the same straight-drop search** twice. Change only the key. A single comparison against a full movement search would mix two different effects.
