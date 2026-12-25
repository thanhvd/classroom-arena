# Proposal

## Why

So far there is one game, the wheel. A class that sees the same game every day stops looking. The marble race is the first game of the original in which every student takes part with an object of their own, and in which the order stays open until shortly before the end.

## What Changes

- A second game, "Đường bi xuống dốc": every eligible student is a numbered marble on a long course with pegs, bars, a windmill, turning bars and red bumpers. The camera follows the race, a map and a live list of the first five show the order, and the first marbles over the line are the picked students.
- The lobby shows two cards, in the order of the original: the race is number 1, the wheel number 2.
- One more sound, for a hit on a bumper.

### Differences from the original

| Difference | Basis |
|---|---|
| The winners are drawn first; the race decides which marble is whose | MAP-01 |
| Before the gate opens the marbles visibly change places | The picture before the start must not depend on the draw |
| The finish opens for one marble at a time | With two or three winners the class must see who was first |
| A turn is at most 3 seconds longer than the setting; the original has no known limit | REQ-057, TEST-065 |
| With two or three winners a finish does not light up if another one did less than a second before. That is mostly the second one | Limit for flashing, REQ-095 |
| The list of the first five is empty until the gate opens; the original fills it before the start | Before that there is no order |
| The map does not mark the part of the course that is in the picture | The picture follows the leaders, and their dots are the lowest |
| The list shows the roll numbers of the first five, not the places 1 to 5 | Their order is the place, and the number finds the marble |
| Own title, texts, course and artwork | DEC-002 |

### Not in this change

Other games. A choice of courses. A physics library.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `game-scenes`: what the class sees in the marble race (REQ-056, REQ-057).
- `game-stage`: the lobby lists more than one game.

## Impact

- New: `src/games/marble-race.ts` with its test, `e2e/marble-race.spec.ts`. Changed: `src/games.ts` (one line in the list), `src/icons.tsx`, `src/sound.ts`, `src/styles.css` (one color), `README.md`, `e2e/game-stage.spec.ts` and `e2e/app-shell.spec.ts` (the lobby has two cards), `src/games.test.ts` and `src/games/recorder.ts` (the first picture is also compared on tall screens).
- The scene contract stays as it is. Stored data does not change. No new dependency.
