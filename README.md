# Blockfall

Learn JavaScript by building games on your computer. Start with an empty grid and draw a single cell. By the end you can watch seven bots fight for survival, take over a board, or run your own two-player club.

**Seven core courses · 152 lessons · 152 coding drills · 38 optional bug hunts.** Each lesson has an interactive experiment. Write the working code yourself, try it in a live preview and check your understanding against a new input.

## Install or update

The [latest release](https://github.com/chingunhub/learning/releases/latest) includes the course and installers for Mac and Windows. Run the same command for a first install or an update. It downloads Node for you, backs up existing progress and opens Blockfall.

**Mac** · Paste into Terminal on an Apple silicon or Intel Mac.

```bash
curl -fsSL https://github.com/chingunhub/learning/releases/latest/download/install.sh | bash
```

Once Blockfall opens, you can close Terminal. To resume, double-click **Blockfall** on the Desktop or in your home folder’s **Applications** folder. The icon starts the local server. A bookmark works only while that server is running.

**Upgrading from 0.3.3 or earlier on Mac?** If opening the icon or reloading the course shows `127.0.0.1 refused to connect`, rerun the Mac command above once the [latest release](https://github.com/chingunhub/learning/releases/latest) is 0.3.4 or newer. The installer replaces the launcher and keeps your saved work. The fix keeps macOS from stopping the course server when the launcher exits.

**Windows** · Paste into PowerShell on a 64-bit Intel or AMD PC.

```powershell
irm https://github.com/chingunhub/learning/releases/latest/download/install.ps1 | iex
```

When **Update** appears in an installed copy, it gives you the command for your computer. Progress stays local to each machine. To start again while keeping earlier work, choose **App settings → Learning runs**.

On a Mac, press **⌘W** to close just the course tab or window. Once your code is saved, you can close the editor without a warning. A live mentor call, unsent message or other temporary work can still ask for confirmation. The desktop server stops about eight seconds after its last window closes, allowing time for a reload or an active grading run to finish.

If a page feels slow, choose **App settings → Check scrolling** and scroll up and down for five seconds. The local report shows the browser, server architecture, startup time and gaps between frames. **Copy results** leaves out your code, chats and learning run.

Blockfall lives in `~/Library/Application Support/Blockfall` on Mac and `%LOCALAPPDATA%\Blockfall` on Windows. Deleting that folder also removes your saved work.

## Pick a starting point

The links below open your local copy after you start the server. Each course starts independently. You can start with a supplied engine and later switch to the one you wrote.

| Course | Drills | A good first experiment |
| --- | ---: | --- |
| [Build Blockfall](http://127.0.0.1:21481/course/1) | 27 | Click one cell. Why did a whole column change? |
| [Code a CPU opponent](http://127.0.0.1:21481/course/2) | 9 | Predict a bot’s landing, then change the price of leaving a hole. |
| [Replay & Training Lab](http://127.0.0.1:21481/course/3) | 12 | Rewind a drop, change one input and race your best T-spin. |
| [Game feel studio](http://127.0.0.1:21481/course/4) | 20 | Clear a row and move the next piece while the fragments are still falling. |
| [Build a bot arena](http://127.0.0.1:21481/course/5) | 27 | Reach the same cells by two routes. Only one scores a spin. |
| [Game modes and battles](http://127.0.0.1:21481/course/6) | 29 | Watch seven bots, change their speeds, then play an eighth seat. |
| [Multiplayer lab](http://127.0.0.1:21481/course/7) | 28 | Open player two in a second window, add lag and reconnect mid-round. |

**Optional bonus** · [Build Echo Vault](http://127.0.0.1:21481/course/8) adds 12 lessons, 12 coding drills and four bug hunts in a separate puzzle game. Its progress is tracked separately. Including the bonus, the library has 164 lessons, 164 drills and 42 bug hunts.

**Course map** shows where projects share code. Choose **Try a demo** to play a finished example before starting a drill.

## Run it from this repo

You need [Node 24 or newer](https://nodejs.org).

```bash
npm ci
```

```bash
npm run app
```

The first launch builds the interface and opens http://127.0.0.1:21481. After changing the source, use `npm run dev` for hot reload or run `npm run build` before starting the packaged interface. Stop the background server through **App settings → Stop Blockfall** or run this command.

```bash
npm run app -- stop
```

### A desktop shortcut

On Windows, this puts a Blockfall icon on your desktop:

```bash
npm run shortcut
```

Double-click it and the course opens in its own window, with no console. Close the window and the server stops by itself a few seconds later. Reloading the page doesn't stop it, and with two windows open it stops when the last one closes.

Use `npm run app -- --no-open` when you want a persistent server for development.

Upgrading from 0.3.1 or earlier? To bring over browser bookmarks, saved experiments and frame recordings, open **App settings → Learning runs** and choose **Import bookmarks and recordings from the old address**. Reload to see them. This opens port 4800 just for the copy, in the same browser. It skips existing entries and leaves the original data untouched.

## Learn beside your code

- **Brief** gives you a concrete job and a way to try it. In a multi-step brief, choose **Drill steps** to jump to a numbered instruction and its place in the code. Tick off the parts you finish. Open **Lesson** beside the editor to revisit the explanation or run an experiment. You can pop the brief, preview and mentor into separate windows. Keep the main tab open.
- **Inspect a cell** follows one coordinate through a diagram, including changes across steps or several boards. Select a square or use the arrow keys on the inspector. See [the first lesson](http://127.0.0.1:21481/learn/m01/l1-the-grid) for a canvas you can paint, erase and redraw one row at a time.
- **Follow a path** steps through a diagram one decision at a time. In the brief you can jump from a decision to the line that handles it. In [the two-piece puzzle](http://127.0.0.1:21481/learn/m11/l6-look-ahead), predict a landing, then try every reply and inspect the holes under the bar.
- **Step through** runs a lesson example. **Trace** in the editor runs a small editable example against your own files. Try [the grid](http://127.0.0.1:21481/learn/m01/l1-the-grid), write through one row and watch which other rows change. Pin the run, create independent rows and run again. Select a value to plot its history or a painted pixel to see the call that drew it.
- **Trace example** under a failed check follows the listed functions in your editable example. Choose one, then jump between calls. In a drill file, **Alt Enter** follows the statement under your cursor. If the line never runs, edit the input to reach it.
- **Edit example → My examples** saves up to eight inputs per drill and learning run in this browser. Add `console.assert(condition, message)` to check a prediction. **Run all** runs each copy in isolation on your current code. **Find failure** opens that recording at the first failed check. These examples are separate from grading.
- **Calls** in Trace follows one invocation across recursion or `await`. Try [two players claiming a name](http://127.0.0.1:21481/learn/m35/l20-who-signed). Choose the first call, then follow **Next** and **Resume**. A striped interval shows where the other call had a turn.
- **Frame lab** in supported previews lets you record an input sequence, pin a build and run your edit from the same starting state. **Inspect** shows the first frame where the readings disagree. A clock can diverge before a piece visibly moves.
- **Inspect → Try a move** pauses the foundation game and copies its current board. Add a block, reposition a piece and trace a single call. **Next position** shows the squares your code actually tried. Pin a run and change one cell to compare the outputs. You can save these inputs under **My examples**. A copy keeps the current queue and uses a fixed value for future random draws.
- **Hints** lets you choose a symptom directly. After passing or submitting three attempts you can reveal **Solution**, compare files and **Run both** versions on one input. The two programs can reach the same print on different steps. A match on this one example says nothing about untried inputs.
- **Saved** opens versions. Name a copy before an experiment or revisit the latest passing version. Compare it to your code and restore one file or the whole drill. Look under editor tools on smaller screens.
- **Start fresh** makes another named learning run. Return to your earlier work from the same menu. Chapter checks, bug hunts and review give you a chance to explain a result or fix a broken example outside the main sequence.

You can compare runs side by side on this computer. Copy a lesson or drill link into a second tab and it will open the same run, even when another tab has a different one selected. These local links do not transfer your files to another computer.

| Shortcut | Action |
| --- | --- |
| Ctrl K | Search lessons, headings, drills and bug hunts |
| Ctrl P | Find a file or function, or enter a location like `grid.js:6` |
| Ctrl Shift F | Search project text, including your recent edits |
| Ctrl click | Follow a definition |
| Alt Enter | Trace visits to this line in the example |
| Ctrl . | Next edit in the drill or next TODO |
| Ctrl S | Format and save |
| Ctrl Enter / Ctrl Shift Enter | Restart the preview / submit |
| Ctrl J | Toggle output |
| Ctrl Shift M | Open or close the mentor |

### Keep a playable copy

After passing a playable step, open **My builds → Play & save** in the library. Under **Sources** you can try code from earlier courses you completed in the same learning run. This selection affects the player and download. Grading keeps its own supplied dependencies.

Choose **Download project** for a ZIP with your code, a README, the runtime and build files. Unzip it first. For a browser game, open `index.html` directly. A multiplayer build needs Node. In its folder, run `npm install` and `npm run serve`, open the local address it prints, then choose **Open player 2**. The exported club starts with an empty league. Your course records, hidden tests, tutor conversations and credentials stay out of the archive.

## Build the game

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

After step 17 the preview is a complete game, run by a short file that calls only code you wrote. Steps 18 to 23 are optional polish on top of it, and steps 24 to 27 add call-outs, floating pieces, a combo counter, a chain meter that shatters, and a few quiet sounds.

## Code a CPU opponent

Choose **Code a CPU opponent** on the home screen to start directly. The finished reference engine is supplied read-only. The nine drills share a separate workspace, so an implementation from an earlier drill becomes part of the opponent you eventually play.

| Step | What you write | What you can try |
| --- | --- | --- |
| 1 | Measure heights, holes, and bumpiness | Edit a well and inspect its roof and buried cells |
| 2 | Simulate a hard drop on a scratch board | Try a two-line clear, then shift the square one column |
| 3 | Rank candidate moves with a weighted evaluation | Watch a greedy bot pick and play a move |
| 4 | Search legal movements and kicks with breadth-first search | Step through a tuck under a ledge |
| 5 | Generate the keep and hold branches | Compare what each branch leaves in the preview queue |
| 6 | Look one piece ahead with a bounded beam | Compare greedy and two-piece choices on the same board |
| 7 | Run repeatable trials with a lock budget | Reproduce a top-out on the same turn |
| 8 | Compare two policies by paired seed | Inspect the mean change, worst seed, and new top-outs |
| 9 | Run and referee a two-well duel | Play your CPU for twelve pieces and replay the same bag |

The duel is turn-based. Move, rotate, lower, or hold your piece, then hard-drop to commit both turns. Each player gets two visible upcoming pieces and an independent copy of the same seeded bag.

## Replay & Training Lab

In [Try a demo](http://127.0.0.1:21481/course/3), pick **Ghost race** and click **Restart** to focus the controls. Try `C S X` on the T pocket. You get a single. Now restart and try `C S C X`. That second turn changes the lock into a T-spin double. Choose **Replay attempt** and step back one frame to see why.

[Start the first lesson](http://127.0.0.1:21481/learn/m39/l1-start-the-tape) to build the lab yourself. The course supplies the engine and CPU movement helpers. Each drill adds to the same project.

| Drills | What you build | Try it in the preview |
| --- | --- | --- |
| 1–3 | A fixed-step recorder, game driver and seekable player | Wait ten frames between two inputs. Rewind to the last quiet frame. |
| 4–6 | Alternate endings, first-difference detection and portable recordings | Erase the Right at frame 199 in **Stack study**. Choose **Compare → First change**. Rewind one step and **Take over**. |
| 7–9 | A puzzle editor, short board codes and a goal checker | Pick **Train here** on a recording or edit one of eight examples. Share the board code with a friend. |
| 10–12 | Reachable landings, a bounded solver and a personal ghost | Try **Split pair** with budgets of 1 and 2. The first search stops after one board. The second finds a perfect clear. Play its proof. |

**Record a duel.** In the CPU course, play at least one round and choose **Save duel**. In the replay lab, choose **Replay → CPU duel** in the same browser and learning run. Demos share their own storage. To switch browsers, choose **Copy saved duel**, then **Tape file → Load tape**. With an unedited duel, **Tape file → Both seats → Save JSON** keeps both recordings in one file. On the other computer, choose **Open JSON** and **Load tape**. A turn-based duel preserves input order and lines up both drops. Free play records the gaps between inputs in 20 ms frames.

**Make a challenge.** Rewind to an active piece over a stack at most eight rows high. **Train here** copies the settled blocks and starts the piece at spawn. Pick a queue of one to four pieces and a goal for the final lock. **Find landings** previews the first placement. **Solve** checks whole routes and replays the winning inputs. A search that reaches its budget leaves the answer open.

**Race your best.** The first command starts the clock. The lab saves a verified best locally for each board, queue and goal. To challenge someone else's time, paste their winning recording into **Tape file** and choose **Race tape**. A board code carries the puzzle alone.

| Control | Action |
| --- | --- |
| `←` `→` `↓` or `L` `R` `D` | Move one cell |
| `↑` or `C`, `Z`, `A` | Turn clockwise, counterclockwise or halfway |
| `S`, `Space` or `X` | Slide to the floor with `S`. Drop and lock with `Space` or `X`. |
| `H` | Hold in free play and CPU duels |
| `←` `→` while reviewing | Step one frame backward or forward |

## Game feel studio

Try [scoring a combo](http://127.0.0.1:21481/learn/m19/l11-melody). Select one note, enable **Solo** and change the length of the chain. **Step through** shows how the numbers behind the sound were chosen. In [the next lesson](http://127.0.0.1:21481/learn/m19/l12-envelopes), inspect a sample on the waveform and save the effect as a WAV.

| Drills | What you build | What to watch |
| --- | --- | --- |
| 1–4 | Clear snapshots, responsive spawning, recovery and a spring | The next piece moves while a previous landing is still visible. |
| 5–10 | Chain pressure, shatter physics, bubble boundaries and an aurora | Two touching cells merge. Two diagonal cells keep the sky between them. |
| 11–14 | Web Audio phrases and envelopes, character reactions and a cue director | A perfect clear gets its own room in the mix. |
| 15–20 | WebGL2 shaders, a moving field, textures and a recovery path | Take the graphics context away mid-game and bring it back. |

## Build a bot arena

In [the perfect clear puzzle](http://127.0.0.1:21481/learn/m21/l7-proof), pick the first drop. See how far the search gets before its budget runs out. Then [try a repeated position](http://127.0.0.1:21481/learn/m21/l8-memory) and switch between **Search every time** and **Remember failures**. Can the bot finish with the same budget?

In [the rematch viewer](http://127.0.0.1:21481/learn/m30/l27-rematch), jump from **First split** to **Highlight** on seed 103. Inspect the pocket just before Master lands its triple. The last drill can rerun the same 24 pairs with your own bot and play back the individual inputs.

| Drills | What you build | How to test a decision |
| --- | --- | --- |
| 1–5 | Rotation history, spin recognition and setups | Compare two arrivals at the same landing. |
| 6–10 | Perfect-clear search, pruning and opening patterns | Try an impossible count, then a board that can empty. |
| 11–14 | Long combo wells, 6–3 stacking, defence and adaptation | Change the pending garbage and see when a style gives way. |
| 15–19 | A strategy selector, a budget and a replayable arena | Give two policies the same pieces and measure what the extra search buys. |
| 20–23 | Compact board representations, hold and multi-turn planning | Replay a proposed route to an empty well. |
| 24–27 | Triple-spin pockets and the moves that can reach them | Check the route against the actual game and rerun the matchup. |

## Game modes and battles

Build Sprint, Blitz, Dig, Survival, Marathon and Free play. Then add Zone practice, Duel and Battle royale.

| Drills | What you build |
| --- | --- |
| 1–4 | Win conditions, countdowns, rising garbage and timed finishes |
| 5–8 | Attack, cancellation and simultaneous locks on a shared clock |
| 9–12 | Zone charge, frozen rows, release and battle timing |
| 13–16 | Real-time bot pacing, taking control and playing to the last survivor |
| 17–22 | A pool of Web Workers, stale reply checks, targeting and a round report |
| 23–29 | A keyboard-friendly menu, board and ghost settings, remapping, persistence and scene cleanup |

## Multiplayer lab

Use two windows on the same computer. Your browser client and Node server exchange real WebSocket messages. The course provides a local practice environment. The local league identities and reconnect tickets are exercises for that environment. Keep the server on loopback and only run trusted code.

| Drills | What you build | Experiment |
| --- | --- | --- |
| 1–4 | Socket, messages, clock readings and a client/server boundary | Delay a reply and compare the clocks. |
| 5–9 | A queue, locked rules, a start clock, input IDs and public state | Deliver a key twice and inspect the other player’s view. |
| 10–14 | Authoritative gameplay, prediction, correction and spectating | Play under delay and listen for duplicate effects. |
| 15–18 | Reconnection, timeouts and match recordings | Drop a seat. Replay a round and change one input. |
| 19–23 | Signed profiles, ratings, challenges and a widening match search | Claim the same name from two windows. Settle a result twice. |
| 24–28 | Room chat, rate limits, moderation, stickers and receipts | Lose a receipt and retry without posting twice. |

<a id="build-echo-vault"></a>

## Optional bonus · Build Echo Vault

Choose **Build Echo Vault** under **Optional bonus** on the home screen or [open the first lesson locally](http://127.0.0.1:21481/learn/m13/l1-read-the-room). The twelve drills share a new workspace. Your code takes a room from a few rows of text to a playable six-room campaign. An echo repeats the inputs from a previous walk while you move alongside it.

| Steps | What you build | Try it in the preview |
| --- | --- | --- |
| 1–3 | Blueprint parser, movement, and crate pushes | Park a crate, bump a wall, and inspect the resulting cells |
| 4–6 | Pressure plates, simultaneous movement, and a shared clock | Predict what happens when two actors push the same crate or a door closes around a runner |
| 7–9 | Input recordings, sealed echoes, and branching history | Leave an echo holding a plate, scrub a tape, and undo across a rewind |
| 10–12 | Portable replays, a bounded solo solver, and a campaign cabinet | Design a room that needs an echo, prove an escape works, and replay your personal best |

The first five vaults introduce crate switches, timed gates, and two-echo puzzles. You design the sixth. Use the directional buttons, arrows, or WASD to move. Space waits, Z seals the current walk, Backspace undoes, and R restarts the campaign room. Best recordings are stored in the preview browser.

## How it's organized

| Folder | What |
| --- | --- |
| `content/` | Course files including `mNN-*/module.json`, lessons (`*.md`), drills (`task.md`, `starter/`, `solution/`, `tests/`, `example.js`) and optional `bug-*/` cases |
| `server/` | The local curriculum, progress, grading, previews, exports and mentor |
| `sandbox/` | Test runner, recording canvas, trace worker, preview support and local multiplayer host |
| `shared/` | Types and logic used on both sides of the local API |
| `web/` | The interface (Vite + React), with the lesson visuals in `web/src/viz/` |
| `data/` | Your progress and logs. Git-ignored |

The first forge drill of a new workspace can declare `engine: blockfall` in its front matter. The loader mounts the earlier workspace's finished reference `src/` files under read-only `engine/`. The `libraries` mapping mounts other completed reference projects by folder. A new workspace saves its own code under `src/` and can add separate entry points for workers and servers.

## How a drill is graded

Your files are bundled with esbuild and run in a child process with a timeout. Game rules are plain functions, so the tests call them directly. Drawing code is handed a fake 2D context that records what was painted and answers "what colour is at this point?", so the tests check the picture and not the exact calls you made. The live preview uses a real canvas.

Each drill carries your project into the next step. After you move on, an earlier drill opens at its own checkpoint so you can revisit its code and tests. For saves made before checkpoints existed, the editor identifies reconstructed versions and links to your latest project.

Passed coding drills can also appear in the home screen’s review warm-up. A review starts with a separate copy of the starter. Each review has its own mentor conversation and files. Submitting it grades recall and schedules the next review. A hint or a mentor reply before your first submission makes it a practice attempt with a three-day follow-up. Opening the mentor or drafting a question still lets you try unaided. Reviews leave the project and its grade alone.

## Commands

The shortcut and `npm run app` open [Blockfall](http://127.0.0.1:21481). After you close the last course window, the server gives you about eight seconds to reload, lets grading finish, saves your work and stops. For a server that stays up, run `npm run app -- --no-open`. Stop it with `npm run app -- stop`.

```bash
npm run app        # open the course, building and starting what it needs
npm run dev          # local server with hot reload
npm run build        # build the browser interface
npm start            # run the built interface
npm run typecheck    # TypeScript checks for the platform
npm test             # platform, multiplayer, debugger and runnable examples
npm run verify       # starters must fail and solutions must pass
npm run verify -- m38  # check only matching paths
npm run test:journey # carry a real save through all courses and restart
npm run test:rematches # replay 96 pairs and verify the recorded boards against the bots
npx playwright install chromium  # once before browser checks
npm run test:browser # build, play demos, inspect lesson layouts and test the editor
```

The journey and browser checks start their own disposable servers. Browser tests use a stand-in for paid mentor calls. Set `BLOCKFALL_BROWSER` to `firefox` or `webkit` to use another installed Playwright engine.

For Mac packaging changes, run **Check Mac browser performance** on the candidate branch. It starts the installed app through Launch Services, which `npm run app` skips. For a manual check, close all course windows, wait ten seconds, double-click the Desktop icon, wait another ten seconds and reload. Confirm that you can resume, then repeat from Applications.

To publish a version, update the version in `package.json` and `package-lock.json`, merge the change, then push the matching tag on the merged commit (for example, `v0.3.4`). The [Release workflow](.github/workflows/release.yml) checks the tag, runs `npm ci` and `npm run release` with Node 24, and publishes both installers, the archive and the manifest. The build includes `install/blockfall.icns` on every platform. After publication, run **Check Mac update** with the previous and new versions to verify the public installer, saved progress and shutdown on Apple silicon and Intel.

| Setting | Default | Meaning |
| --- | --- | --- |
| `BLOCKFALL_PORT` | `21481` | The port the course runs on |
| `BLOCKFALL_DATA` | `data` | Where progress, logs and mentor conversations are kept |

## The mentor

The mentor is optional. Drag the mascot out of the way, open chat, or pop it out to another display. **Ask mentor** prepares a draft you can edit before sending. A voice call can continue while you move the panel.

**Talk** uses OpenAI’s [GPT-Live 1.2](https://developers.openai.com/api/docs/models/gpt-live-1.2) by default. Expand **Call** to see the voice model and the separate model that helps with code and tools. Set `BLOCKFALL_MENTOR_VOICE_MODEL` before starting the server to override only the voice model.

Open the mentor in the course library to choose the next topic or return to an **Unsent question**. A draft stays with its lesson or project in the current tab. Reloading, closing the tab or switching runs discards it. If a reply ends early, the mentor marks it as incomplete. It never resends a question automatically.

From **Try a move**, choose **Ask mentor → Preview board** to inspect a copy of your position before sending. You can ask the mentor to animate a turn or a walk through Echo Vault, even in a call. Select a cell, use the step arrows and **Expand** the sketch to follow that square. The diagram illustrates the mentor’s explanation. Use **Trace move** to check what your own code actually does.

Enter your own Anthropic or OpenAI key in the mentor panel. Voice uses OpenAI and requires microphone access. You can opt in to remembering a key on supported systems. The selected service receives the conversation and relevant course material, including code and results. **Context → Include activity details** controls additional information such as the cursor, experiment or trace you are viewing. The tutor can still read project files when you turn off those extra details. Keep private information out of practice files and prompts.

## Credit and licence

Blockfall's platform began as a version of [Forge Academy](https://github.com/chingunhub/mongo-graphql-react) adapted for game programming. Both projects use the [GNU AGPL v3](LICENSE).
