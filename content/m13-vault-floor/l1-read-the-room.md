---
title: "Read a room from a blueprint"
minutes: 8
---

In **Echo Vault**, you can walk to a switch, rewind the room, and watch your past self walk there again. This time you are free to go through the door. By the end you will be able to save that escape as a short line of text and build a room that needs an echo to solve.

Start with arrays, strings, loops, and functions. This course has its own workspace. The canvas artwork and five blueprints are supplied. You write the movement, time loop, undo, replay format, and campaign. Your sixth room will be playable alongside the first five.

## What stays on the floor?

Look at the receiving room. If you walked one cell right, what would the old player cell show? Just floor. If a crate slid onto a switch, the switch would still be there when the crate moved again. These observations give you two layers of data.

```viz-grid
{ theme: 'vault', title: 'Receiving', size: 24, rows: ['#########','#@.$a#..#','#....A.E#','#########'],
  steps: [
    {mark:[[1,1],[1,3]],caption:'Lift @ and $ out of the drawing. Store their starting cells and leave floor beneath them.'},
    {mark:[[1,4],[2,5],[2,7]],caption:'The plate a, its door A, and the exit E are permanent terrain.'}
  ] }
```

## Give a cell an address

Number the cells across the first row, then continue across the next. On a four-column board, `(x = 1, y = 2)` is cell `2 * 4 + 1 = 9`. Coordinates start at zero. The flat array will let us compare two actors' locations with an ordinary number comparison.

Record the spawn and exit even when their index is zero. A room missing either marker cannot be played. A second spawn also makes the drawing ambiguous. Returning `null` gives the preview one clear way to report a bad blueprint.

### Zero is an address

Suppose a first attempt used `if (start)` to decide whether a map had a spawn. `indexOf` gives the position of the first matching entry, or −1 when it can't find one. Use **Step through** and watch what happens at the very first cell.

```js trace
const tiles = ['@', '.', 'E'];
const start = tiles.indexOf('@');
const missing = tiles.indexOf('$');
console.log(start, Boolean(start));
console.log(missing, Boolean(missing));
```

JavaScript treats 0 as false and −1 as true. A truth test would reject the marker we have and accept the one we couldn't find. Pick a value that means “unseen” and compare it explicitly. Try the same input with the marker at index 1 to see why the mistake is easy to miss.

Select the crate, then switch to **Terrain**. Its cell number stays the same. Which character does the parser leave behind?

```viz address
{}
```

```quiz
Q: A box leaves a pressure plate. Which value tells you the plate is still there?
- [ ] The previous box location stored in the drawing
- [x] The terrain tile at that cell
- [ ] The number of available echoes
> A box changes its address. The terrain layer keeps its plate for the whole room.
```

In the preview, switch blueprints and check the reported exit address against the width of each room.
