---
title: "Drill: put time and colour into a frame"
kind: forge
workspace: studio
env: node
summary: "Turn RGB values into GLSL, cache uniform locations and draw a frame with the correct clock, size and chain energy."
focus: ["src/uniforms.js","src/pigment.js"]
parts:
  - { title: "Write a GLSL colour", file: src/pigment.js, symbol: vector }
  - { title: "Find the uniforms", file: src/uniforms.js, symbol: makeFrame }
  - { title: "Draw one frame", file: src/uniforms.js, symbol: makeFrame, cue: "function draw(" }
readonly: ["preview.js","src/water.js","reef.js"]
preview: preview.js
needs: ["m37/l17-uniforms"]
---

The starter has a vertex shader and the drawing functions for one jellyfish in `src/water.js`. Your two files give them colour and a clock.

### 1. Write a GLSL colour

In `src/pigment.js`, `vector(rgb)` gets an array of three integer colour channels from 0 through 255. Return a **string**. Divide each by 255 and print it with exactly three decimal places. Use a comma and space between the numbers.

`vector([255, 128, 0])` should produce `'vec3(1.000, 0.502, 0.000)'`. Leave the input array alone. The supplied `pigments()` calls your function to make GLSL source before linking.

### 2. Find the uniforms

Write `makeFrame(gl, program)` in `src/uniforms.js`. Fetch these locations once with `gl.getUniformLocation(program, name)`.

| Name | What the shader expects |
| --- | --- |
| `uSize` | Width and height in drawing buffer pixels |
| `uTime` | Seconds, or zero for a still image |
| `uHeat` | Energy clamped to 0 through 1 |

### 3. Draw one frame

Return a function `draw(ms, heat, still)`. When **called**, it should do the following.

1. Read `gl.drawingBufferWidth` and `gl.drawingBufferHeight`. Set `gl.viewport(0, 0, width, height)`.
2. Select `gl.useProgram(program)`. Set the uniforms with `gl.uniform2f(location, width, height)` and `gl.uniform1f(location, value)`.
3. Call `gl.drawArrays(gl.TRIANGLES, 0, 3)` once. The vertex shader gets the three vertex numbers automatically.

## Remix it

Use **Time** to hold the jellyfish still, then raise **Heat**. Swap the colours in `pigment.js`. Try `heat * heat` in the last `mix`. At half heat, how much hot colour should that give you?

Those colour choices are yours. The checks cover RGB conversion and JavaScript drawing calls. The preview shows the result of compiling the shader itself.

## Hints

### Joining three channels

In `vector`, map the three values to strings first. Once you've joined them, wrap the result in `vec3(` and `)`.

### The first frame draws too early

Make three local variables in `makeFrame`. Return a function which uses all three. Only the inner function should draw.

### Resizing stretches the scene

Size can change between any two frames. Keep the addresses outside the inner function but read the size inside it.

### Still mode cools the water

Set time to `still ? 0 : ms / 1000`. Still images keep the current heat.
