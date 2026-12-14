---
title: "Where does the floor go?"
minutes: 16
---

We want a cleared row to disappear from the live board, appear as ice below it and stay there until the Zone ends.

Here's an appealing first attempt. Put the ten coloured cells back on the bottom of the grid. The renderer will pick them up for free. What will `fullRows` do on the **next** placement?

It'll clear them again. And award the points again.

## Keep two collections

`game.grid` contains only playable rows. `zone.bank` contains complete pictures. Movement, collision and scoring only see the first. The renderer sees both.

Remember the first collision drill? We used `grid.length` for the floor. That small choice is about to pay off.

```viz shelf
{}
```

## Make room for an exceptional run

Our ordinary board has 20 rows. We give the Zone six extra rows of headroom. The first six banked lines expand the picture. After that, every new banked line raises the floor by one.

```js trace
for (const bank of [[], Array(6), Array(7), Array(20), Array(26)]) {
  const height = Math.min(20, 26 - bank.length);
  console.log("Live", height, "total", height + bank.length);
}
```

We're using empty slots in place of coloured rows. Look for the first time the total stops growing.

A 20-line bank leaves six playable rows. A 24-line bank leaves two. If the final square clears both, the live grid is briefly empty. We must release **before** asking the player for another move.

Here's why shrinking from the top works. The engine just removed the full rows and added exactly that many empty rows at the top. Remove no more than that many. The surviving blocks keep their distance from the floor.

## Put the colours back in order

The landing note is a flat list of cells. Collect them by `row` in a Map. Use `col` to put each colour in the right place. Sort the numeric row keys. A plain `sort()` is alphabetical and would put row 12 before row 9.

The newly frozen rows go **above** the older ones.

## A moving piece and a new spawn are different

Suppose the grid is 12 rows high. A falling T has its box at row 5. When we restore eight empty rows above the stack, that T belongs at row 13. If we left it at row 5, it would jump away from its landing.

A piece that **just spawned** hasn't been moved yet. Give it the normal start at row 0 and repeat the spawn check. That can turn a blocked entrance into a narrow escape.

```quiz
Q: The well was 9 rows high when you released a bank. Your moving piece was at row 3. Where does its box belong now?
- [ ] 3
- [x] 14
- [ ] 0
> Add the 11 restored rows to the live row. Row zero is for a fresh spawn.
```
