# Proposal

## Why

Two games are ready. The marble race follows a few leaders down a course, and most students see their marble only at the start. In the duck race every student sees their own duck from the start to the first finish, and any of them can still win until the last sprint, two seconds before it.

## What Changes

- A third game, "Bầy vịt về bến": every student who can be called is a duck with the roll number, in a lane of its own. All ducks swim to the right along a river, past rocks that stop them and whirlpools that turn them around. In the last seconds blue flames push ducks from the back to the front.
- A list of the first three with their names, on the bank above the river.
- The ducks that cross the line first are the picked students. They become large and carry their names on a sign.
- The lobby shows three cards, in the order of the original: marble race, wheel, duck race.
- One more sound, a quack.

### Differences from the original

| Difference | Basis |
|---|---|
| The winners are drawn first, and the race is made for them | MAP-01 |
| The river moves past, and the finish comes into view only at the end. In the original the whole way is in one picture | Rocks and whirlpools can be where a duck meets them, and the picture before the start tells nothing |
| The list of the first three is on the bank. In the original it covers the first lane | Noted as a defect in the evidence |
| Up to 12 students have their names at the ducks, all others only the number. In the original some of 35 have a name | Names on some ducks would mark them |
| These names are fainter while a duck crosses the picture quickly. In the original they are always clear | White letters that move fast flash (WCAG 2.3.1) |
| Ducks have the color of the student. In the original all are yellow with a colored spot | GAP-04, and a duck is easier to find |
| At 8 seconds the rocks come after 1.3 seconds, the sprint after 3.7 and the flames after 4.85. In the original it is 2.8, 4.96 and 6.08 | The finish and the names are part of the turn |
| With 8 seconds a turn takes one second more for each student after the first | Each finish needs its own moment |
| Own title, texts, sounds and artwork | DEC-002 |

### Not in this change

Other games. A choice of rivers.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `game-scenes`: what the class sees in the duck race (REQ-069).
- `game-stage`: the lobby lists three games.

## Impact

- New: `src/games/duck-race.ts` with its test, `e2e/duck-race.spec.ts`, and `src/games/tools.ts`, to which four small helpers and the words for the places move from the marble race and the wheel.
- Changed: `src/games.ts` (one line in the list), `src/icons.tsx`, `src/sound.ts`, `src/styles.css` (five colors), `README.md`, the tests that count the cards, and test helpers that both races use.
- The scene contract stays as it is. Stored data does not change. No new dependency.
