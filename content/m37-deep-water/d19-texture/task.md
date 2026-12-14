---
title: "Drill: update a texture in place"
kind: forge
workspace: studio
env: node
summary: "Create a texture, choose how it samples and update the same allocation every frame. Watch the strands follow your curve."
focus: ["src/strip.js"]
parts:
  - { title: "Allocate a texture", file: src/strip.js, symbol: createStrip }
  - { title: "Update the strip", file: src/strip.js, symbol: createStrip, cue: "update(bytes)" }
  - { title: "Release the handle", file: src/strip.js, symbol: createStrip, cue: "dispose()" }
readonly: ["preview.js"]
preview: preview.js
needs: ["m37/l19-texture"]
---

Implement `createStrip(gl, width)` in `src/strip.js`. Return an object with `update(bytes)` and `dispose()` methods.

### 1. Allocate a texture

Ask `gl.createTexture()` for a handle. Throw an `Error` if you get null. Select `gl.TEXTURE0` and bind your handle on `gl.TEXTURE_2D`.

Call `gl.texParameteri(target, name, value)` for the four choices below. All names and values are constants on `gl`.

| Name | Value |
| --- | --- |
| `TEXTURE_WRAP_S` | `CLAMP_TO_EDGE` |
| `TEXTURE_WRAP_T` | `CLAMP_TO_EDGE` |
| `TEXTURE_MIN_FILTER` | `LINEAR` |
| `TEXTURE_MAG_FILTER` | `LINEAR` |

Set aside the full storage with `gl.texImage2D`. Use these arguments, in order.

```text
target, level, internal format, width, height, border, format, type, data
```

Use level 0, both formats `gl.RGBA`, the given width, height 1, border 0, type `gl.UNSIGNED_BYTE` and data `null`.

### 2. Update the strip

On every `update`, select the unit and bind the same texture again. Another part of the drawing code might have changed either one. Call `gl.texSubImage2D` with the supplied bytes. Both offsets are 0.

```text
target, level, x offset, y offset, width, height, format, type, bytes
```

### 3. Release the handle

`dispose` calls `gl.deleteTexture(handle)` once. After that both methods should do nothing.

**Try it.** Play the preview. Compare with the chart in the last drill. Drag **Time** back to the same instant and see if the same current returns.

## Hints

### My update hits a different texture

Name `gl.TEXTURE_2D` once. A tiny local function to select the unit and bind the texture keeps setup and update together.

### The upload works once, then fails

Watch the two long calls. The update gains two offsets at the front but loses an internal format and a border.

### I can still draw after disposal

The two returned methods can share a local boolean through a closure. Only one of them ever changes it.
