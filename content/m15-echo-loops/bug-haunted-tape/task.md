---
title: "An echo keeps walking"
kind: bughunt
scene: m15/d7-play-a-tape
summary: "An echo makes a single move onto a plate. One beat later it walks off the plate even though its recording ended. The player still has three beats left."
---

An echo makes a single move onto a plate. One beat later it walks off the plate even though its recording ended. The player still has three beats left.

## Reproduce it

Run **Trace**. Read the command at beat zero, beat one and beat two for both echoes. Try replacing the first tape with a longer one. When does the extra move first appear?

## Prove the fix

An exhausted tape should contribute a wait command on every remaining beat. Keep the same actors in the same slots. Try two tapes of very different lengths and check the live actor stays last.

## Hints

### 1

The first beat after the end of the short tape is the interesting one.

### 2

A wait is a real command in this game. What does the code use when there is no recorded command?

### 3

Look up tape[beat] directly. Supply a dot for a missing command instead of returning to the beginning.
