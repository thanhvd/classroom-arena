# Proposal

## Why

In the five games that are ready the class follows figures, votes or a wheel. A claw machine has another kind of suspense: a few balls hang in the claw, everybody sees the grip go down, and nobody knows who falls next.

## What Changes

- A sixth game, "Cua máy gắp bóng" (the crab machine picks up balls): every student is a ball in a heap. A crab on a rail lets down several arms and lifts three to seven balls at once.
- The grip starts at 100% and falls. The bar shows a mark for each ball that will fall. Whenever the grip reaches a mark, one ball rolls back into the heap. So the number is always true, and it never says whose ball is next.
- The balls that are left are carried to the chute. There the grip reaches 0 and the claw opens. The balls come out and open one after the other in the order in which the students were drawn, each with a large sign.
- The lobby shows six cards, in the order of the original: marble race, shrinking zone, crew vote, claw machine, wheel, duck race.

### Differences from the original

| Difference | Basis |
|---|---|
| The winners are drawn first, and the claw acts this out | MAP-01 |
| The grip has marks, and a ball falls exactly at a mark. In the original the number falls and balls drop at any value, as far as one observed turn shows | A number that the class sees must be true. It must not look as if 80% were safe |
| At 8 seconds two balls fall, as in the original. At 15 and 20 seconds three to five fall, by chance, so up to seven hang in the claw. In the original there are always three | More seconds have room for more balls. At 8 seconds nobody could follow a third fall. The number tells nothing about who stays, and the marks show it anyway |
| All balls are lifted in one grab, as in the original. There are no further grabs | With one grab after the other the last one would always be the right one. In one grab every ball has the same chance at any moment |
| Two or three balls stay when two or three students are drawn; with too few students fewer balls fall, or none | REQ-065 knows only one drawn student |
| Balls show the number, and the given name in classes up to 12. In the claw the short name stands below. In the original there is only the given name | GAP-01. Names are not unique, numbers are, and 60 names could not be read |
| So the class knows whose balls hang in the claw, as in the original. What it does not know is who stays | The suspense is in the grip. Opening the ball shows the name large, and the order |
| A ball that rolls back says something friendly that fits everybody. In the original it says that it escaped | Being called is no danger, and falling is no judgement |
| No physics. The balls lie in a fixed heap, and each one rolls back to its own place, also when there is a gap | The same picture for the same moment, on any computer |
| Several arms, one for each ball. In the original three balls hang on one claw and cover each other | Names can be read |
| No near miss and no slipping cable before the end, as the original has them. The grip slips in jerks instead | The marks say when a ball falls. A false alarm would contradict them |
| No laser at the beginning; the arms spread and go down | REQ-065 does not name it |
| The names at the end are on signs, and the turn takes exactly the time of the setting. In the original it takes 0.4 seconds more | The signs are part of the turn |
| Own title, texts, crab, balls and chute | DEC-002 |

### Not in this change

Other games. A claw that the teacher steers. New sounds.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `game-scenes`: what the class sees in the claw machine (REQ-065).
- `game-stage`: the lobby lists six games.

## Impact

- New: `src/games/claw-machine.ts` with its test, `e2e/claw-machine.spec.ts`.
- Changed: `src/games.ts` (one line in the list), `src/icons.tsx`, `README.md`, and the tests that count the cards or name the number of a game.
- The scene contract, colors and sounds stay as they are. Stored data does not change. No new dependency.
