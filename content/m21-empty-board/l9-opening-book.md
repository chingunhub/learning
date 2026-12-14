---
title: "The picture in the opening book"
minutes: 16
---

Put a piece into each marked group of four cells. The result is a neat rectangle with a four-by-four space on its right. The picture makes it look easy. What if the first piece you get is supposed to be at the **top**?

An opening diagram is a target. The order you can build it depends on your letters, the pocket and which shelves already exist.

## Read it one letter at a time

This exercise uses two starting patterns. [FOUR's guide to the Grace System](https://four.lol/perfect-clears/grace-system/) shows a way to save a T and study a small remaining box. Its [Perfect Clear Opener guide](https://four.lol/perfect-clears/opener/) explores a different family of shapes with options for the I. Our diagrams use the same geometric ideas. We'll test them under the movement rules in **our** game.

Step through the bag. Which piece needs to wait in hold? Then try a different bag with an early O.

```viz opening
{}
```

## Read a board that someone else started

The simplest way to recognise a half-built diagram is to go through its cells and keep a count for each letter.

```js trace
const used = new Map();
for (const [letter, filled] of [['L', true], ['S', false], ['L', true]]) {
  const soFar = used.get(letter) ?? 0;
  used.set(letter, soFar + Number(filled));
}
console.log(used.get('L'), used.get('S'));
```

Here `filled` is a boolean. `Number(true)` is one and `Number(false)` is zero. Running this line for every marked cell also gives us entries with a count of zero.

- **Four** means the whole group is occupied. Its colour doesn't matter.
- **Zero** means we still want that letter.
- Anything in between means our picture is partly covered. Reject it.

An extra block in the blank area also rules out the picture. A useful opponent must give up an opening when garbage changes the board.

## A search with a tiny branching factor

For each possible piece in hand, find the straight drops that cover **only** its marked cells. All groups contain four cells and every piece covers four cells. If all four match, you've found the exact target.

```js
const onTarget = pieceCells(piece).every(({ row, col }) =>
  diagram[row - (grid.length - 4)]?.[col] === piece.type
);
```

The optional lookup `?.` lets an out-of-range row fail the comparison. On the original board the diagram runs from row 16 to 19. Counting up from the floor also works if the board changes height. A well shorter than four rows cannot fit this diagram.

Now use the same recursion as before. There are usually one or two possibilities after filtering, sometimes none. Stop when all groups are present. Try another diagram if you can't finish the first.

```quiz
Q: You finished a diagram with six pieces. Should the bot announce a perfect clear?
- [ ] Yes, the book is always right
- [x] No. It has proved only that the opening shape can be built
- [ ] Yes, as long as hold is full
> The remaining space still has to be filled by legal moves. A forecast can fail.
```

## Reflect the diagram

Mirror a J horizontally and you get an L. Mirror an S and you get a Z. Look at `src/layouts.js`. It's easy to double a small library of ideas by reflecting both the **places** and the **letters**.
