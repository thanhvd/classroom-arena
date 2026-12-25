# Proposal

## Why

Three games are ready, and in two of them somebody is ahead. In the shrinking zone nobody is: the whole class runs around on a map, and the zone leaves more and more students outside, who are safe. The last seconds belong to four students whom the class can compare.

## What Changes

- A fourth game, "Vòng tròn trên đảo": every student who can be called is a small figure with a conical hat and the roll number, on an island with four places. All run around in a circle that becomes smaller. Whoever is outside is labeled "An toàn".
- On the way strawberries rain into a red zone, and everybody in it runs out.
- When four are left, the picture moves closer. Each has the name and a chance in percent. A parcel comes down on a parachute, opens, and a wind blows all but the picked students out of the zone.
- The picked students get large signs with number and name, in the order in which they were drawn.
- The lobby shows four cards, in the order of the original: marble race, shrinking zone, wheel, duck race.

### Differences from the original

| Difference | Basis |
|---|---|
| The winners are drawn first, and the turn is made for them | MAP-01 |
| All stand on the island at the start and run. In the original a plane drops the class | REQ-058 does not name it; the first picture is the one before the start |
| The last zone stands still from the moment only four are left. In the original its middle moves once more | REQ-058 does not name it; the picture moves closer then, and names can be read |
| Who runs and who stands at the edge can show about two seconds early who leaves next, and so who the last four are. It never shows who of them is drawn | Whoever leaves has to be at the edge in time |
| The percentages are true: they add up to 100, nobody has 0% or is certain, and somebody with 40% is drawn in 40% of such turns. In the original they do not add up and mean nothing | A class with statistics lessons will ask |
| When two or three are drawn, the percentages say who will be called as number 1. In the original this is open | Only then they add up to 100 |
| With fewer than four students the percentages are for all of them | There are no four |
| The picture moves closer to the last four, and the others leave it | Names and numbers can be read from the back |
| Strawberries fall into the red zone, and a wind out of the parcel ends the game. In the original it is a zone of bombs and a shock wave | A friendly game for a school; own artwork (DEC-002) |
| More than 12 students have only the number until four are left. In the original all have names | With 35 names the map cannot be read |
| Names and numbers are fainter while somebody runs | White letters that move fast flash (WCAG 2.3.1) |
| The zone is as wide as the picture, so an oval on most screens | The same turn on every screen |
| The turn takes exactly the time of the setting. In the original it takes about half a second more | The signs are part of the turn |
| Own title, texts, places and artwork | DEC-002 |

### Not in this change

Other games. A choice of maps. New sounds.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `game-scenes`: what the class sees in the shrinking zone (REQ-058).
- `game-stage`: the lobby lists four games.

## Impact

- New: `src/games/shrinking-zone.ts` with its test, `e2e/shrinking-zone.spec.ts`.
- Changed: `src/games.ts` (one line in the list), `src/icons.tsx`, `README.md`, the tests that count the cards or name the number of a game, and one test helper that gets a size.
- The sign with a name moves from `src/games/duck-race.ts` to `src/games/tools.ts`, because both games use it. The duck race looks the same.
- The scene contract, colors and sounds stay as they are. Stored data does not change. No new dependency.
