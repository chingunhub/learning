---
title: 'Remember the best'
minutes: 10
---

Play a great game, close the tab, and it never happened. Your game forgets everything the moment the page goes away, so there's nothing to beat next time, and beating your own best is most of the reason to play again.

This step gives the game a memory that outlives the page. It's small, and it's the first time in the whole course that your code has to deal with something it can't trust.

## Where things live

Everything your game knows is in one object, and that object lives in the page's memory. Reload the page and it's built again from nothing.

| Lives in | Survives a reload? | Survives closing the browser? |
| --- | --- | --- |
| A variable, an object | No | No |
| `localStorage` | Yes | Yes |

`localStorage` is a small cupboard the browser keeps for each website. It has three methods worth knowing:

```js
localStorage.setItem('name', 'Ada');  // put something in
localStorage.getItem('name');         // 'Ada'
localStorage.getItem('nothing');      // null: there's no such thing in the cupboard
```

Each item has a **key**, a name you choose, and a value.

## It only holds text

There's a catch. The cupboard stores **strings** and nothing else. Hand it a number or an object and it turns it into text in its own unhelpful way:

```js
localStorage.setItem('best', { score: 1200, lines: 14 });
localStorage.getItem('best'); // '[object Object]'   the data is gone
```

So you do the turning yourself, with a format made for it. **JSON** is a way of writing data as text, and JavaScript has both directions built in:

```js trace
const text = JSON.stringify({ score: 1200, lines: 14 }); // '{"score":1200,"lines":14}'
const data = JSON.parse(text);                           // { score: 1200, lines: 14 }
data.score += 50;
console.log(text, data.score);
```

The saved text is a snapshot. Change a value on the parsed object and check the text again. What would you have to write back?

`stringify` on the way in, `parse` on the way out. What comes back is a **new** object with the same contents.

```quiz
Q: A best score of 1200 is saved with `localStorage.setItem('best', 1200)` and read back with `localStorage.getItem('best')`. What comes back?
- [ ] The number `1200`
- [x] The string `'1200'`
- [ ] `null`
> Everything comes out as a string. `'1200' > 900` happens to work in JavaScript, and `'1200' + 50` gives `'120050'`. Parse what you read before you use it.
```

## Nothing you read back can be trusted

Here's the new idea. Every value in your game so far was made by your own code, a moment ago, so you knew its shape. What's in the cupboard is different. By the time you read it:

| What might be there | How it happens |
| --- | --- |
| Nothing | The first visit, or the player cleared their browser data |
| Text that isn't JSON | Something else wrote to the same key, or it was cut short |
| JSON of the wrong shape | An older version of your game saved a plain number, or a list |
| Numbers that make no sense | Someone opened the developer tools and typed `-5`, or `"lots"` |

And `JSON.parse` doesn't return a polite "sorry" for bad text. It **throws an error**, and an error nobody catches stops your game dead, on the title screen, before the player has pressed a key.

So reading has two guards. The first catches the error:

```js
try {
  data = JSON.parse(text);
} catch {
  // the text wasn't JSON: carry on with nothing
}
```

`try` runs the code inside it. If anything in there throws, the `catch` block runs instead of the game stopping.

The second guard is for text that parsed fine and is the wrong **shape**. Check that you got what you expected, field by field, before believing it:

```js
Number.isInteger(data.score) // true for a whole number. false for 1.5, NaN, a string, undefined
```

If either guard fails, the answer is the same honest default: **no best yet**. The player loses an old record at worst. They never lose the game.

```quiz
Q: The cupboard holds the text `oops` under your key. Your loader calls `JSON.parse` on it with no `try`. What does the player see?
- [ ] A best score of 0
- [ ] The word "oops" where the score should be
- [x] A game that doesn't start
> `JSON.parse('oops')` throws. Without a `try` around it, the error stops the code that was setting the game up. With one, the loader falls back to "no best yet" and the game starts normally.
```

## Even the cupboard can say no

One more thing can go wrong, and it's on the way **in**. In a private window, or when the cupboard is full, or when the browser has storage switched off, `setItem` itself throws. Sometimes even reaching for `getItem` does.

Saving a best score is a nicety. It must never be the reason a game breaks. So the writing gets a `try` as well, and reports whether it worked:

```js
saveBest(storage, best); // true if it was saved, false if the browser refused
```

Edit the sample or simulate a failed read. The text stays inside this example. Your actual record is safe.

```viz store
{}
```

## Pass the cupboard in

Look at that last line. The cupboard is a **parameter**. Your functions don't reach for `localStorage` themselves; they're handed a storage and use whatever they're given.

You know this move by now. `update` was handed `dt`. The shuffle was handed `random`. It's the same idea, for the same reasons:

```compare
--- ✘ Reaches for the browser
function loadBest() {
  // … localStorage.getItem(…)
}
// Only runs in a browser, and
// reads whatever is really there.
--- ✔ Is handed its storage
function loadBest(storage) {
  // … storage.getItem(…)
}
// loadBest(localStorage) in the game.
// loadBest(anyObjectWithGetItem) to try
// a broken cupboard on purpose.
```

That second version is how you find out what your code does with a missing value, with garbage, with a cupboard that throws. You don't have to break your real browser to see it. You hand over a pretend storage that misbehaves in exactly the way you want to check.

## Keep the browser at the edge

Notice where none of this goes: into `game.js`. Your game's rules have never touched the browser. They don't know about the canvas, the keyboard or the clock, and they shouldn't learn about storage now.

| Layer | Knows about | Examples |
| --- | --- | --- |
| The rules | Only the game object | `update`, `tryMove`, `landPiece` |
| The edge | The browser | The loop, the key events, drawing, and now storage |

The best score is compared and saved by a small function at the edge, called once when a game ends. The rules never find out it exists.

```quiz
Q: Why should `landPiece`, which knows the game has just ended, not save the best score itself?
- [ ] Because saving is slow
- [x] Because the rules would then depend on the browser's storage, and could no longer be run or checked without it
- [ ] Because a best score can only be saved once per page load
> Everything in `game.js` can be driven with plain values, which is how you've tested it for 22 steps. One call to `localStorage` in there and every one of those functions needs a browser.
```

Next you'll write the loader, the saver and the small function that joins them. The preview shows your best score in the side panel, and keeps it when you reload.

```checkpoint
Q: Instant horizontal movement uses a repeat interval of zero. What could go wrong with `while (timer >= interval) timer -= interval`?
L: m08/l17-handling
- [x] Time never decreases, so the loop can run forever
- [ ] It moves exactly one square
- [ ] JavaScript silently changes the interval to 1
> Handle instant movement separately. Bound it by the wall or the first blocked step.
---
Q: The player clears four, locks a piece without clearing, then clears four again. What bonus can survive the middle lock?
L: m08/l20-bigger-rewards
- [x] Back-to-back
- [ ] The consecutive-clear combo
- [ ] Both
> A quiet lock ends a combo. It doesn't replace the last clear, which is what the difficult-clear chain remembers.
---
Q: A hold and a turn were requested during the entry delay. The pocket is full. What should the turn affect?
L: m08/l21-between-pieces
- [x] The piece coming out of hold
- [ ] The piece going into hold
- [ ] Every piece until the next clear
> Spend hold first, then the buffered turn. Consume both requests once.
```
