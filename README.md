# Blockfall

Learn JavaScript game development by building a falling-block puzzle game, one small step at a time. It runs on your own computer: a short lesson, then a drill while the idea is fresh, with a live canvas preview beside the editor that shows what your code does as you type.

"Blockfall" is a working name. The game is the course's own: seven four-block pieces in a well ten cells wide, with its own palette and look.

## Get started

One pasted line installs everything, including its own Node, and puts an icon on your desktop. It downloads about 60 MB. No database, no account, and no admin rights.

On Windows, paste this into PowerShell:

```powershell
irm https://github.com/chingunhub/learning/releases/latest/download/install.ps1 | iex
```

On a Mac, paste this into Terminal:

```bash
curl -fsSL https://github.com/chingunhub/learning/releases/latest/download/install.sh | bash
```

Running the same line again later updates the course and keeps your progress. It installs into `%LOCALAPPDATA%\Blockfall` on Windows and `~/Library/Application Support/Blockfall` on a Mac; delete that folder and the desktop icon to remove it.

## Run it from this repo

You need [Node 24 or newer](https://nodejs.org).

```bash
npm ci
```

```bash
npm run app
```

The first launch builds the interface, which takes about 20 seconds. Then the course opens in its own window at http://127.0.0.1:4800. The server keeps running in the background; stop it with the ⏻ button in the top bar, or:

```bash
npm run app -- stop
```

### A desktop shortcut

On Windows, this puts a Blockfall icon on your desktop:

```bash
npm run shortcut
```

Double-click it and the course opens in its own window, with no console. Close the window and the server stops by itself a few seconds later. Reloading the page doesn't stop it, and with two windows open it stops when the last one closes.

`npm run app` is unchanged: a server started that way keeps running until you stop it.

## What's in it

| Step | Lesson | Drill |
| --- | --- | --- |
| 1 | The grid, and drawing it | Draw the well |
| 2 | Pieces as data | A piece in the well |
| 3 | The game loop and gravity | Make it fall |
| 4 | Movement and collision | Move it, and stop it |
| 5 | Locking and clearing rows | Lock, clear, next piece |
| 6 | Rotation | Turn a piece |
| 7 | Wall and floor kicks | Your own kick table |
| 8 | Kick tables by piece and by turn | Kick tables by piece and by turn |
| 9 | The bag and the queue | Deal the pieces |
| 10 | Hold | Hold a piece |
| 11 | Where will it land? | The ghost and the hard drop |
| 12 | Lock delay | Lock delay |
| 13 | Holding a key down | Your own key repeat |
| 14 | Scoring | Keep score |
| 15 | Spins | Spins |
| 16 | Levels and speed | Level up |
| 17 | Game states, and the finished game | The finished game |
| 18 | Handling: DAS, ARR and instant | Handling settings |
| 19 | A half turn | A half turn |
| 20 | A beat when rows clear | The beat and the flash |
| 21 | Bigger rewards | Back-to-back and the perfect clear |
| 22 | Between pieces | The entry delay, and keys that wait |
| 23 | Remember the best | A best score that lasts |
| 24 | The game says what happened | Landing notes, mini spins, and names for every landing |
| 25 | Things that float and fade | Call-outs that float |
| 26 | A meter that heats up, and breaks | The combo counter and the chain meter |
| 27 | A little sound, and no more | A few quiet sounds |

After step 17 the preview is a complete game, run by a short file that calls only code you wrote. Steps 18 to 23 are optional polish on top of it, and steps 24 to 27 add the juice: call-outs, floating pieces, a combo counter, a chain meter that shatters, and a few quiet sounds.

Not in the course, and good next projects: rows above the visible well; sound; touch controls; and timed or 40-line modes.

## How it's organized

| Folder | What |
| --- | --- |
| `content/` | The course: `mNN-*/module.json`, lessons (`*.md`), drills (`task.md`, `starter/`, `solution/`, `tests/`) |
| `server/` | The local server: curriculum, progress, grading, previews, the AI mentor |
| `sandbox/` | What runs your code: the test runner, the fake canvas the tests draw on (`kit.mjs`), and the preview page's canvas set-up (`stage.js`) |
| `web/` | The interface (Vite + React), with the lesson visuals in `web/src/viz/` |
| `data/` | Your progress and logs. Git-ignored |

## How a drill is graded

Your files are bundled with esbuild and run in a child process with a timeout. Game rules are plain functions, so the tests call them directly. Drawing code is handed a fake 2D context that records what was painted and answers "what colour is at this point?", so the tests check the picture and not the exact calls you made. The live preview uses a real canvas.

Drills build on each other: each one starts from the game code you wrote in the one before.

## Commands

```bash
npm run app        # open the course, building and starting what it needs
npm run dev        # dev mode on http://localhost:4800 (hot reload, content re-read per request)
npm run verify     # every drill: the reference solution must pass, the starter must fail
npm run typecheck  # TypeScript checks for the platform
```

| Setting | Default | Meaning |
| --- | --- | --- |
| `BLOCKFALL_PORT` | `4800` | The port the course runs on |
| `BLOCKFALL_DATA` | `data` | Where progress, logs and mentor conversations are kept |

## The mentor

The Mentor button opens an AI tutor that can read the open lesson, your code and your test results. It uses your own Anthropic or OpenAI API key, which you paste into its panel. Nothing is sent anywhere until you do.

## Credit and licence

Blockfall's platform (the editor, grader, previews, progress, lesson visuals and mentor) comes from [Forge Academy](https://github.com/chingunhub/mongo-graphql-react), with the database and project pages taken out. Like Forge Academy, it is licensed under the GNU AGPL v3: see [LICENSE](LICENSE).
