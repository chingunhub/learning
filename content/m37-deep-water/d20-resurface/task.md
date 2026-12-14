---
title: "Drill: keep playing through context loss"
kind: forge
workspace: studio
env: node
summary: "Recover from a lost graphics context without resetting the game, losing a move or reusing an invalid texture."
focus: ["src/tide.js"]
parts:
  - { title: "Open a scene", file: src/tide.js, symbol: tide }
  - { title: "Draw a frame", file: src/tide.js, symbol: tide, cue: "draw(ms" }
  - { title: "Handle context loss", file: src/tide.js, symbol: tide, cue: "Listen for loss" }
  - { title: "Close the scene", file: src/tide.js, symbol: tide, cue: "dispose()" }
readonly: ["preview.js","src/shoal.js","src/ocean.js"]
preview: preview.js
needs: ["m37/l20-resurface"]
---

Finish `tide(canvas, create)` in `src/tide.js`. The supplied `src/ocean.js` uses your controller to choose between WebGL and Canvas 2D. You only own the WebGL side.

### 1. Open a scene

Call `canvas.getContext('webgl2', { alpha: false, depth: false, antialias: false })`. If a context is available, pass it to `create(gl)`. That function builds a fresh program, uniform locations and texture. It returns an object with `draw` and `dispose`.

A missing context or an exception from `create` means we have no scene for now. Return the controller even in that case. Don't retry on each frame.

### 2. Draw a frame

Your controller's `draw(ms, heat, still)` should return `false` when there is no scene. Otherwise pass **all three** arguments through to its `draw` method and return `true`. Let a bug in that method reach the console.

### 3. Handle context loss

Listen on the canvas. On `webglcontextlost`, call `preventDefault` on the event and forget the scene. Its resources are invalid already. On `webglcontextrestored`, build a **new** scene with the same context. Ignore an extra restore when you already have a scene.

### 4. Close the scene

`dispose()` removes both listeners and calls the live scene's `dispose()`, if any, once. Calling it again is safe. Future draws return `false` and late events have no effect.

**Try it.** The starter uses Canvas 2D. After your changes, choose **Deep water**, start a chain, then use **Test loss** and **Restore**. Look under **•••** on a small screen. If the browser has no test extension, compare **Canvas 2D** with **Sky** and use Trace for the loss and return. Your work travels with you into the battle and multiplayer projects under **Setup → Environment**.

## Hints

### The GPU fails at startup

Use a local variable for the current scene. Put the call to `create(gl)` inside a small function with a `try/catch` so you can reuse it on restoration.

### Loss and shutdown look the same

One variable can answer whether drawing is possible. Another boolean can distinguish a temporary loss from a permanent shutdown.

### Restoring a closed scene

Give each listener a name. Keep them inside `tide` so that both listeners and the two methods can see the same variables. Save the very same functions for `removeEventListener`.
