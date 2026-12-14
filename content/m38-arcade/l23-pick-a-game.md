---
title: "A menu that survives a reshuffle"
minutes: 16
---

Your local season ends with a scorecard. Someone else opens your game and wants to try **Dig**. Which drill do you tell them to download?

Let's get to one download. The first screen needs to answer two questions for a player who's never read this course. What can I play? What happens if I press Start?

Choose a game, then slide a new title into the first slot. Keep an eye on the two selections.

```viz mode-list
{}
```

## An address that moves

Your friend picks button number 2. Then you add a new mode above it. The browser knows what “2” means, and it will select the wrong game with perfect confidence.

```js trace
const games = ['sprint', 'dig', 'blitz'];
const slot = 1;
const favourite = games[slot];
games.unshift('survival');
console.log(games[slot], games.indexOf(favourite));
```

Try `games.reverse()` in place of `unshift`. Can you get a test to pass despite the faulty assumption about slots?

An **ID** like `'dig'` belongs to the game. We can change its title, move it, translate it or draw a different thumbnail. We still know which rules to start. Keep the ID in memory. Derive the position when you need it.

## One list, two shelves

Keep a small directory of records like this one.

```js
{ id: 'dig', title: 'Dig', group: 'solo' }
```

The first operation is `filter`. It returns a new array with just the records that pass a test. Look for the old ID **inside that result**. If it's missing, pick the first visible game. If the list is empty, return `null` for the selection and give the player something else to do.

```quiz
Q: You remember 'dig', switch to Battle and find 'dig' only in the full directory. Which test should decide whether to keep it selected?
- [x] Does a visible row have the remembered ID?
- [ ] Is the previous index smaller than the new list length?
- [ ] Does any game in the directory still use that ID?
> The highlighted button and the game started by Play need to name the same visible entry.
```

## Writing to the page

The preview shell provides an empty element for your choices. A canvas is great for pictures. For a choice a person can tab to and activate by pressing Enter, the browser already has a good building block.

```js
const button = document.createElement('button');
button.type = 'button';
button.dataset.level = 'cave';
button.textContent = 'Cave <3';
tray.replaceChildren(button);
```

Open the Elements panel in a browser and look for `data-level`. A string assigned to `dataset.level` becomes a readable attribute on the button. `textContent` puts characters on the page literally. The angle bracket belongs to the title.

For several buttons, collect them first. `tray.replaceChildren(...buttons)` passes each one as a separate argument. Call it on an empty array and it clears yesterday's game list.

## A choice the player can tell apart

Colour helps a sighted player. `aria-pressed` communicates the choice to someone using a screen reader. Give each button a string value of `'true'` or `'false'` with `setAttribute`. A false value still has the attribute, so style it with `[aria-pressed="true"]`.

After the drill, use the Solo and Battle tabs. This first build can launch the first game on each shelf. You'll wire the other buttons next. Returning to the menu still costs a reload. By the last drill you'll be able to leave a seven-bot battle and start another game in the same document.
