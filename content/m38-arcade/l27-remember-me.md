---
title: "What if yesterday's settings don't fit?"
minutes: 16
---

Your game starts with Bubbles and a violet board. You delete a scene during development. The next day the menu tries to open it anyway.

Here are a few saves left by older and newer builds. Try repairing just the bad fields. Then give two actions the same key.

```viz option-recovery
{}
```

## Reading is a separate operation

`localStorage` remembers strings between visits when the browser allows it. The first visit can return `null`. A later visit can throw before we even see a value. The settings file might also be half-written or copied from somewhere else.

Accept a function such as `() => window.localStorage`. Call it **inside** a `try` block. This lets a test pass a tiny fake store or make the act of accessing storage fail.

```js trace
const samples = ['{"sound":false}', '{"sound":"false"}', 'bad data'];
for (const text of samples) {
  try {
    const saved = JSON.parse(text);
    console.log(typeof saved.sound, Boolean(saved.sound));
  } catch {
    console.log('unreadable');
  }
}
```

Notice the second result. A non-empty string can be truthy even when the word in it is “false”. Accept booleans only.

## Rescue independent fields

Start with the system's reduced motion choice and a fresh copy of the layout. Copy **known fields** whose values still exist in the menu. A retired scene is no reason to lose a perfectly good board colour.

Our envelope is `{ version: 1, settings: ... }`. A brand new file format needs an explicit reader. If we ever add version 2, this is where we could translate version 1 before applying these checks.

```quiz
Q: A saved profile has valid Bubbles, sound off and a scene that no longer exists. What should the player see?
- [x] Bubbles and sound off on the default scene
- [ ] A fully reset profile
- [ ] An empty menu until the old scene is installed
> Independent settings can recover separately. An input layout has an additional constraint across several fields.
```

## Some fields belong together

Each physical key must have at most one owner. Imagine the user swapped C and Space and then the stored Hold key went missing. Restoring just Hold to C leaves both Drop and Hold on C.

Treat the keyboard as one unit. Use the known action names to collect its values. Check each against `available` and compare the size of a `Set` of those values with the number of actions. Accept the whole set or use the default layout. Leave unexpected fields behind.

## Write when something changes

Changing a setting, leaving a match or choosing another game are all reasonable moments to save. A frame at 60 Hz is a terrible one. Keep playing if the write fails. Tell the player the choice will last for this visit.

Try choosing a different scene, switching off sound and starting a game. Before the next drill, return to the menu. That reload which used to lose the settings is now a test.
