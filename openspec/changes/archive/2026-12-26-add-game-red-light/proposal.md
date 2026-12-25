# Proposal

## Why

In the seven games that are ready something moves all the time. This one lives from the opposite: the whole class walks, and at a red light everybody is suddenly still. Children know the game from the schoolyard, so nobody has to explain it.

## What Changes

- An eighth game, "Đèn đỏ hóa tượng" (at red all turn into statues): the class walks towards a line. A large sign with shape and word gives the signals: go, wait, stop, go, stop.
- With the second green light most students cross the line and are done. Four stay before it and stand still as statues, with large names.
- A lamp lights them up one after the other, and a butterfly flies along in its light. At the end it sits down on the shoulder of one statue. It tickles, the statue giggles and wobbles, and this student is called.
- With two or three drawn students the butterfly flies on and sits down on each of them, in the drawn order. All of them keep a large sign.
- One new sound, a short giggle.
- The lobby shows eight cards, in the order of the original: marble race, shrinking zone, crew vote, statues, clock, claw machine, wheel, duck race.

### Differences from the original

| Difference | Basis |
|---|---|
| A game of statues instead of a robot proctor who catches somebody. A butterfly from outside makes a statue giggle. Nobody makes a mistake, no reason such as "dropped the pen" is given, and no text says that somebody lost | Decision of 2026-12-25. A reason that blames a named child, or can become a nickname, does not fit a class |
| A lamp with a soft, wide light instead of a laser, and a road sign instead of a robot | Decision of 2026-12-25, DEC-002. Nothing recalls the TV series with this game: no doll, no masks, no uniforms, no weapons |
| Waiting has a signal of its own, a triangle, and the class slows down. In the original the robot only pretends to turn round, and the badge stays green | A word on a green badge contradicts its color. The order green, wait, red, green, red stays |
| Each signal has its own shape and word. In the original only the color of a small badge and of the sky changes | The game must work without seeing colors |
| Before the first green light the sign says "SẴN SÀNG" (ready) for half a second to a second, without a shape | The picture before the start and the first one of a turn are equal, and a green light before the start would be wrong |
| The winners are drawn first, and the butterfly acts this out | MAP-01 |
| The class walks from left to right on every screen, and those who are done stay in the picture beyond the line. In the original they walk away from the viewer and disappear | In a class of 60 everybody must be seen to take part |
| The four walk forward to a place just before the line, one below the other, equally far from it, and become larger. In the original they stay where they are | Their names must be readable from the back, and nobody must seem to be the last one |
| Up to 12 students have their short name below them, a little fainter while they walk; in larger classes only the four have names, and the numbers are faint while the class runs across the line. The original shows given names while walking and short names at the end | GAP-01, DEC-011. Names are not unique, numbers are. White text that moves quickly flashes |
| With four students or fewer nobody crosses the line: all of them stand before it, and no text speaks of a line that is crossed | REQ-060 does not say what happens then |
| Two or three students can be called in one turn | REQ-060 knows only one drawn student |
| Large signs at the end, and the turn takes exactly the time of the setting. In the original it takes 0.4 seconds more | The signs are part of the turn |
| Own title, texts, figures and sign | DEC-002 |

### Not in this change

Other games. A signal that the teacher switches by hand.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `game-scenes`: what the class sees in the game of statues (REQ-060).
- `game-stage`: the lobby lists eight games.

## Impact

- New: `src/games/statues.ts` with its test, `e2e/statues.spec.ts`.
- Changed: `src/games.ts` (one line in the list), `src/icons.tsx`, `src/sound.ts` (one sound), `README.md`, and the tests that count the cards or name the number of a game.
- The scene contract and the colors stay as they are. Stored data does not change. No new dependency.
