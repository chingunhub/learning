---
title: "Fit a well into a message"
minutes: 12
---

A puzzle has no colours to recover. A cell is occupied or empty. Two possibilities fit in a single binary digit.

With ten digits in each row, what does the number 513 draw?

## Give each position a weight

Start on the right with 1. Each step to the left doubles the value. The far left is worth 512. So 513 fills both corners with nothing between them.

Touch the left and right cells in the experiment. Then draw the six blocks of the Bridge challenge, three on each side. Read the decimal number and the little two-character code.

```viz replay-share-a-board
{}
```

An alternative to remembering the weights is to read the row from left to right. Make room for the new digit by doubling the number you've built so far. Add one if this cell is full.

```js trace
let value = 0;
for (const bit of '1000000001') {
  value = value * 2 + Number(bit);
  console.log(value);
}
console.log(value.toString(36));
```

This is the same trick as extending decimal 51 with a 3. In decimal you'd multiply by ten first.

## Pad the empty space

Base 36 has digits 0 through 9 and letters a through z. Two digits can hold 36 × 36 different values. Even a ten-cell row full of ones, 1,023, fits.

An empty row becomes `00`. A single block on the far right becomes `01`. Use `padStart` to keep the width. During decoding, `parseInt(pair, 36)` gets the number back. Convert that number to base 2 and pad to **ten** digits before mapping them into cells. Without those leading zeros the rightmost square might reappear on the other wall.

```quiz
Q: One filled square on the right encodes as 01. Decoding the number gives the binary string '1'. What recovers its original column?
- [ ] Append nine zeroes
- [ ] Use the first available cell
- [x] Pad to ten binary digits on the left
> Leading zeros carry position even though they contribute nothing to the value.
```

## Give the code a grammar

Look at `BF1:P:I:00000000000000p3`. It declares a format, a perfect-clear goal, one I and a body of eight pairs. The last pair is worth 903. In binary that's `1110000111`. A horizontal I in the centre finishes the row.

Check the body length and alphabet before decoding. `parseInt` will accept a valid prefix and quietly stop at a bad character. Also check each value fits ten bits. Even two valid digits such as `zz` can describe a number that's too large.

The final check belongs to `validPuzzle`. A full row is already complete before any move, and a T-spin challenge needs a T at the end of its queue. Passing these checks only gives you a well-formed question. Later you'll have to prove there's an answer.

In the drill export an **asymmetric** board and load it again. A symmetric board can hide a reversed bit order for a long time.
