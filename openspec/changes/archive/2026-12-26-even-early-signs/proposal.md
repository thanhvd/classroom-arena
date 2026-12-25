# Proposal

## Why

An audit of the ten games found no wrong result, but two places where a class could learn an early sign. In the marble race the place above the gate said a lot about the winner: with 60 students the marble at the far right of the first row won 18% of the turns instead of 2%. In the wheel the text "Chậm dần… Ai đây?" always came at the same distance before the stop, so that a simple rule was right in up to 84% of the turns. The draw itself was and is fair.

## What Changes

- Marble race: when the gate opens, the marbles jump out of the tray in all directions and roll on from there. The windmills turn either way. So the place in which the class sees a marble before the gate opens says little about its chance.
- Wheel: the text before the stop comes at a moment that is left to chance. The way that is left then is between a tenth of a turn and a little more than a whole one.
- Shrinking zone: the label "An toàn" is never cut off at the edge of the picture.
- Lobby: the tag of the wheel is "Kim chỉ là mời" instead of "May rủi". "Rủi" means bad luck, and the old tag sounded as if only this game were left to chance.

### Differences from the original

| Difference | Basis |
|---|---|
| Marbles jump over each other for about half a second when the gate opens | MAP-01: nothing tells the result early |
| The text of the wheel has no fixed moment | MAP-01 |

### Not in this change

After the marbles have jumped, a race is a race: whoever is in front has a better chance. In a class of 60 with 8 seconds the winner is nearly always in the front half one second after the gate has opened, as before.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `game-scenes`: what the place above the gate, the text before the stop of the wheel, and the label of the shrinking zone have to meet.

## Impact

- Changed: `src/games/marble-race.ts`, `src/games/wheel.ts`, `src/games/shrinking-zone.ts` and their tests, `e2e/game-stage.spec.ts`.
- The first picture, the length of a turn and the time to prepare a race stay as they are. No change of stored data, no new dependency.
