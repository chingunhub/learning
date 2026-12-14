---
title: "A perfect clear sounds ordinary"
kind: bughunt
scene: m19/d11-melody
summary: "A four-line perfect clear reports the correct score. With sound on, you hear the same three notes as any ordinary four-line clear."
---

A four-line perfect clear reports the correct score. With sound on, you hear the same three notes as any ordinary four-line clear.

## Reproduce it

**Trace** feeds two otherwise identical events into the composer. Count the tones. The low impact is present in both. The perfect phrase should add five pitched notes, the ordinary one just three.

## Prove the fix

Recover the longer phrase without playing two effects together. Try a perfect clear that also qualifies as a spin. Confirm a plain four-line clear keeps its shorter phrase. You can listen under **Perfect** and **Four** in the preview.

## Hints

### 1

Look at which branch wins when a note has more than one distinction.

### 2

The most specific reason to celebrate should get the first chance to choose the phrase.

### 3

Handle perfect before checking row count. Keep the rest of the priority order, including spins over ordinary four-line clears.
