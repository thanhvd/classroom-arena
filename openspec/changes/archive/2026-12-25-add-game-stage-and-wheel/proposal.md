# Proposal

## Why

The app knows the class and can draw students fairly, but no screen uses the draw. With this change a teacher can use the app in a lesson for the first time: start a turn, let the class watch a wheel, see who was picked, and record it.

## What Changes

- The lobby lists the games that are ready. For now this is one: the wheel.
- A stage for all games: start by button or Space, story text, progress line, automatic result. Leaving it cancels the turn.
- The wheel: one sector per student, live name, start by swipe, one stop for each picked student.
- A result with full names and roll numbers. The teacher records the turn, records it and goes on, or closes it without recording.
- Turn length of 8, 15 or 20 seconds in the settings.
- One contract for game scenes, against which the other nine games will be written.

### Differences from the original

| Difference | Basis |
|---|---|
| Winners are drawn before the game starts, and the game acts them out | MAP-01 |
| Games that are not built are not shown. Cards are numbered by their place in the list, so the numbers are those of the original once all ten exist | MAP-02 |
| The wheel lasts exactly as long as the setting, and the progress line is full when the turn ends | GAP-06 |
| With two or three students the wheel stops once for each of them | Not observed in the original |
| The pointer is at the right, where the name of the picked student is upright | DEC-002, readability |
| "Record and go on" adds to the called list only while no-repeat is on | GAP-13 |
| When nobody is left, the settings open on the class tab | DEF-006 |
| A turn waits while the settings are open or the page is hidden | Q-06 left this open |
| No confetti and no camera shake | No requirement; change 8 decides on effects |
| Names on the wheel are faint while it turns quickly, so that it does not flash | DEC-011 |
| Nothing on the stage is cut off on narrow screens | DEF-009, GAP-03 |

### Not in this change

The other nine games, questions, perks, timer, points, sound, voice, and the options for effects and text size.

## Capabilities

### New Capabilities

- `game-stage`: list of games, stage, life of a turn from start to result, turn length, Space key (REQ-001 to 003, 050 to 055, 096, 098, 099).
- `game-scenes`: what each game shows and that it agrees with the picked students. Starts with the wheel (REQ-066 to 068).
- `turn-result`: the result and what the teacher does with it (REQ-070 to 073).

### Modified Capabilities

- `app-shell`: the settings open on the class tab when a turn is requested and nobody is left.
- `student-selection`: what happens when a turn is requested and nobody is left (the open part of REQ-046).

## Impact

- New: `src/turn.ts`, `src/paint.ts`, `src/Stage.tsx`, `src/Result.tsx`, `src/games.ts`, `src/games/wheel.ts`, and `src/games/recorder.ts` for tests.
- Changed: `src/App.tsx`, `src/Lobby.tsx`, `src/Drawer.tsx`, `src/shortcuts.ts`, `src/doubleClick.ts`, `src/icons.tsx`, `src/state.ts`, `src/storage.ts`, `src/messages.tsx`, `src/styles.css`.
- Stored data gains one setting. The format version stays 1.
- No new dependency. No server.
