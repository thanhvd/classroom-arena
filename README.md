# Lên Bảng

A web app that helps teachers in Vietnam pick students at random through short games. "Lên Bảng" is a working title, held in `src/product.ts`. Data stays in the browser on the teacher's device.

Needs Node.js 24 or later.

## Commands

| Command | What it does |
|---|---|
| `npm install` | Installs the dependencies |
| `npx playwright install chromium` | Installs the browser for the browser tests (once) |
| `npm run dev` | Starts the development server and prints its address |
| `npm run typecheck` | Checks the types |
| `npm test` | Runs the unit tests (Vitest) |
| `npm run e2e` | Builds the app and runs the browser tests against the build (Playwright) |
| `npm run build` | Writes the app to `dist/`, a folder of static files for any host |
| `npm run preview` | Serves the build locally |

## Where things are

| File | Purpose |
|---|---|
| `src/state.ts` | The stored state, its defaults and checks, and the functions that change it |
| `src/storage.ts` | Reading and saving on the device, the copy of unreadable data, and following other windows |
| `src/roster.ts` | Names: cleaning, short form, matching with the old list, reading pasted text and files |
| `src/selection.ts` | Who can be picked, the fair draw, and the teacher's choice for the next turn |
| `src/perks.ts` | The seven cards of the result and their deal |
| `src/questions.ts` | Questions: cleaning, default subject, reading files, the draw |
| `src/QuestionText.tsx` | Shows a question or an answer: finds formulas, bold, italic and code |
| `src/formula.tsx` | Turns formulas in LaTeX into MathML; its tables list every command that works |
| `src/QuestionTab.tsx` | Question settings: new question, import, list |
| `src/ClassTab.tsx` | Class settings: classes, name list, attendance, designation, called list, score file |
| `src/Dialog.tsx` | Questions and short forms that need an answer |
| `src/sample.ts` | The 35 invented sample names and the five sample questions |
| `src/messages.tsx` | `showMessage()` and the message area |
| `src/Drawer.tsx` | Settings drawer, its tabs, display settings and rules for a turn, copies of unreadable data |
| `src/Lobby.tsx` | Lobby with the game cards, and the controls it shares with the stage |
| `src/games.ts` | What a game has to provide, and the list of games |
| `src/sound.ts` | The sounds, a table of tones, and silence |
| `src/voice.ts` | The voice: only a Vietnamese one that works on the device |
| `src/effects.ts` | Joins a turn with sound and voice; the only place that does |
| `src/games/` | One file per game, `tools.ts` with what more than one of them uses, and `recorder.ts`, a stand-in canvas for their tests |
| `src/turn.ts` | A turn from the draw to its record, its points and what became of them, and the only animation loop |
| `src/paint.ts` | Draws the picture of a game sharply, and moving text quickly; shakes and lights it up |
| `src/Stage.tsx` | Frame of every game: header, live name, picture, story text, progress, Space and swipe |
| `src/Result.tsx` | Who was picked, and what the teacher does with it |
| `src/QuestionPanel.tsx` | The oral test in the result: question, answer, clock, grades |
| `src/scores.ts` | The total of a student, and the score file for Excel |
| `src/download.ts` | Hands a file to the browser |
| `src/shortcuts.ts` | Single-key shortcuts that do not disturb typing |
| `src/styles.css` | Styles; all colors are variables at the top |
| `vite.config.ts` | Build, including the content security policy |

## Points

A student has one entry in `grades` for each graded turn; the total is their sum. Giving a grade writes the entry of the turn, so nothing is added twice.

## Formulas

A command that is missing shows in red. To add a sign, add its name and the sign to `LETTERS`, `SIGNS` or `TIGHT` in `src/formula.tsx`; `src/formula.test.ts` checks every entry.

## Adding a game

1. Write `src/games/<name>.ts` with one exported `Game`. `src/games.ts` explains each part.
2. Add it to `GAMES` in `src/games.ts`. `e2e/game-stage.spec.ts` and `e2e/app-shell.spec.ts` count the cards of the lobby.
3. Run `npm test`. `src/games.test.ts` checks the contract for every game in the list.
4. Add a test that finds the winners in what the game draws at the end, like `src/games/wheel.test.ts`.

A game only answers what its picture looks like at a given second. Clock, size, start, cancel, reduced motion and result belong to the stage.

Every game has these without any code: a sound for each story text and for the result, the voice, reduced motion, and text size and margin around the picture. For more:

| Wanted | In the game |
|---|---|
| Another sound, a shake, a flash at a moment | An entry in `cues`, such as `{ at: 3.2, sound: 'tick', shake: 0.5, flash: 0.5 }` |
| A sound that does not exist yet | A line in `SOUNDS` in `src/sound.ts` |
| Larger labels with larger text | Multiply their size by `view.textScale`, where there is room |

A game in which one thing leads to the next, such as a race, is played to its end inside `prepare` without names; then the picked students get the places that fit. `src/games/marble-race.ts` does it. Where nothing has to collide, smooth ways through a few random points are enough, as in `src/games/duck-race.ts` and `src/games/shrinking-zone.ts`. The second one also shows chances in percent that are true. `src/games/crew-vote.ts` keeps who leads on the way and who wins at the end on separate dice, so that a class cannot learn a pattern. `src/games/claw-machine.ts` shows a falling percentage that is always true: it has marks, and something happens exactly at a mark. `src/games/pass-the-clock.ts` plans everything without knowing the result, except where the last jump ends. `src/games/statues.ts` does so until the last flight of a butterfly, and shows how a large class can run across the picture without flashing: a ground nearly as bright as the students, and faint numbers on the way. `src/games/card-pack.ts` gives the result away step by step: what is drawn depends only on the clues that lie open, and results with equal clues have equal pictures. `src/games/satellite.ts` lets an attempt fail shortly before its end without a pattern: each attempt goes to any of the few, also to the one before, and how many there are varies.

A game must not blink or shake by itself. The stage follows the settings and leaves out what comes too soon, so that nothing flashes more than three times a second. Measure a whole turn with `measureFlashes` from `e2e/flashes.ts`, as `e2e/marble-race.spec.ts` does. White marks that pass quickly are the usual cause of too much flashing.

## Sound and voice

Names of students are given only to a voice that the browser reports as working on the device (`localService`). Every other voice sends the text to a server. Do not add a fallback.
