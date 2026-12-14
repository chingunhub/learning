---
title: "Drill: compile and link two shaders"
kind: forge
workspace: studio
env: node
summary: "Build and check a WebGL program. Return the useful handle, report real errors and clean up temporary objects."
focus: ["src/compile.js"]
readonly: ["preview.js"]
preview: preview.js
needs: ["m37/l16-light-program"]
---

In `src/compile.js` write `buildProgram(gl, vertex, fragment)`. Use the WebGL 2 context passed as `gl`. The other two arguments are GLSL source strings.

The preview has **Working**, **Bad shader** and **Bad pair**. Try to make every button tell you the truth.

## Compile each stage

Use `gl.VERTEX_SHADER` for the first text and `gl.FRAGMENT_SHADER` for the second.

| Action | WebGL call |
| --- | --- |
| Ask for storage | `gl.createShader(kind)` |
| Give it the text | `gl.shaderSource(shader, source)` |
| Compile | `gl.compileShader(shader)` |
| Check | `gl.getShaderParameter(shader, gl.COMPILE_STATUS)` |
| Read a failure | `gl.getShaderInfoLog(shader)` |

Throw an `Error` if a handle is null. On a failed status, throw an `Error` that includes the actual log. Stop at the first failure.

## Link the pair

Use `gl.createProgram()`. Check for null again. Call `gl.attachShader(program, shader)` for each compiled handle. Then `gl.linkProgram(program)`. Check `gl.getProgramParameter(program, gl.LINK_STATUS)`. Include `gl.getProgramInfoLog(program)` in any link failure.

## Always release temporary handles

- Return the **program** on success. The caller will own it.
- If a program was allocated but can't be returned, call `gl.deleteProgram(program)`.
- Always call `gl.deleteShader(shader)` once per allocated shader, even on success. WebGL can keep an attached shader alive for the program that uses it.

**Trace** gives you a small device you can run with or without WebGL. The grader checks the JavaScript calls, including what gets cleaned up after a failure.

## Hints

### How much of the two shaders is the same?

A local helper `compile(kind, source)` can share the create, supply, compile and check steps.

### A failed compile leaks a shader

Keep an array of handles just outside the `try`. Add a shader as soon as **creation** succeeds, before you know whether compilation will succeed.

### A failed link leaves a program behind

Save the program in a variable outside the `try`. In `catch` delete it if you have one, then `throw error`. In `finally` walk the shader list.
