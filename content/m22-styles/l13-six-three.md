---
title: "Six on the left, three on the right"
minutes: 12
---

Speed Demon has a favourite column. It wants six columns of blocks on the left, a one-column shaft, then three more columns on the right. Count from zero. That makes column **6** the special one.

A vertical I can run straight down the shaft. Something more interesting happens when a pair of shoulders forms above it. The stem of a T can use the same opening.

```viz speed
{}
```

## Take the intentional gap out of the grade

Try this skyline.

```js trace
const heights = [4,4,4,4,4,4,0,4,4,4];
const sides = heights.filter((h, x) => x !== 6);
console.log(Math.min(...heights), Math.min(...sides));
```

Change the height of column 6 and run it again. Now change column 5. Which measurement reflects the height of the walls on either side of the channel?

If you measure ordinary bumpiness, that gap costs eight. The sideways profile we actually want is flat. Compare the nine remaining values instead. The last height on the left now meets the **first** height on the right. That's useful here because we want the shoulders to meet at roughly the same height.

Give a little credit to a solid base. Penalise holes and anything occupying the shaft. You can reward a short route by subtracting a small amount for each input.

## A command list is an imperfect clock

Seventeen soft drops are seventeen entries in a proof. A person might hold Down once. That's why we give input length a small influence. It breaks some ties without being important enough to make the bot skip a great clear.

```quiz
Q: The bot can play a T double in 21 inputs or put the T neatly on the wall in two. Which decision rule would preserve its personality?
- [x] Check important clears first. Use route length to help choose between builders.
- [ ] Always play the shortest route
- [ ] Ignore all turns once the shaft is open
> A small preference in one phase should never outrank a separate must-take opportunity.
```

## Borrow a skill

You already taught Master how to make a roof. Reuse that search on a small allowance. Look at what it returns. A move with a **reply** is a proven setup. The ordinary fallback has Master's tastes. If there's no reply, let Speed Demon go back to building its own shaft.

Later we'll put turns on a real clock. A preference for fewer inputs and a limit on pieces per second are two independent controls.
