# Proposal

## Why

In the six games that are ready the class watches figures, votes, balls or a wheel. This one has the suspense of a party game: something is passed on faster than one can think, everybody sees that the time runs out, and nobody knows in whose hands it will be.

## What Changes

- A seventh game, "Đồng hồ chuyền tay" (the clock that is passed on): the class sits around a table, and an alarm clock jumps from one student to the next. The arc around the clock shows the time that is left.
- After about a third of the time five students move to the middle of the table and stay in play. All others are labeled "An toàn". The clock jumps among the five.
- In the last seventh of the arc the clock jumps once more. It can also come down again where it was. When the arc is empty, it rings, and this student is called.
- With two or three drawn students the clock goes on at once after the first ring and rings for each of the others, in the drawn order. At the end all of them have a large sign.
- One new sound, a ringing alarm clock.
- The lobby shows seven cards, in the order of the original: marble race, shrinking zone, crew vote, clock, claw machine, wheel, duck race.

### Differences from the original

| Difference | Basis |
|---|---|
| An alarm clock instead of a bomb. It rings, nothing explodes, and ringing means "Mời em!" | Decision of 2026-12-25. A bomb that goes off beside a named child does not fit a class. DEC-002 |
| The winners are drawn first, and the clock acts this out | MAP-01 |
| The arc is around the clock itself, not on the table | There is one thing to follow with the eye, not two |
| The arc is empty exactly when the clock rings for the first time, and it never grows. In the original an extra throw follows the last text | A number that the class sees must be true. The last jump therefore lies within the last seventh of the arc |
| The last jump may come down on the same student | Without this the one who has the clock before the last jump could never be drawn, and the class would learn it |
| The five move to the middle, with large names. In the original they stay where they are | In a class of 60 their names could not be read at the edge, and the clock would jump across the whole picture |
| Up to 12 students "An toàn" stands below each name, which stays. In larger classes the safe ones are pale, and one line on the table says how many are safe. In the original the label takes the place of the name | GAP-01. 55 labels could not be read |
| With five students or fewer all of them move to the middle, and nobody is labeled safe | REQ-064 does not say what happens then |
| Two or three students can be called in one turn. The arc belongs to the first ring; the others follow within one or two seconds | REQ-064 knows only one drawn student |
| One student alone: the clock hops on the spot until it rings | The simplest turn that fits the story |
| Students sit around a table that has the shape of the picture. In the original it is an ellipse seen from the side | 60 numbers need the whole edge |
| From 13 students on the edge shows only roll numbers | GAP-01. Names are not unique, numbers are |
| Large signs at the end, and the turn takes exactly the time of the setting. In the original it takes 0.4 seconds more | The signs are part of the turn |
| Own title, texts, table and clock | DEC-002 |

### Not in this change

Other games. A student who passes the clock by a click.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `game-scenes`: what the class sees when the clock is passed (REQ-064).
- `game-stage`: the lobby lists seven games.

## Impact

- New: `src/games/pass-the-clock.ts` with its test, `e2e/pass-the-clock.spec.ts`.
- Changed: `src/games.ts` (one line in the list), `src/icons.tsx`, `src/sound.ts` (one sound), `README.md`, the tests that count the cards or name the number of a game, and the test for the margin, because the lobby is now higher than one screen.
- The scene contract and the colors stay as they are. Stored data does not change. No new dependency.
