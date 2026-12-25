# Proposal

## Why

In the eight games that are ready the class watches something move. In this one it thinks along: three clues lead step by step to a name, and after each one everybody can see who still fits.

## What Changes

- A ninth game, "Gói thẻ ba manh mối" (the card pack with three clues). A closed pack gets one, two and three stars, then it opens.
- One card for each drawn student lies in it. Three clues turn over, on all cards at the same time: roll number (odd or even, and in larger classes the half of the list), family name, first letter of the given name.
- Below each clue stands how many students fit all clues of this card so far. Beside the cards are the numbers of the whole class, and those who fit no card any more become paler.
- Then the class guesses, and the names turn over, one after the other in the drawn order.
- The lobby shows nine cards; the new one has number 3. The game of statues now comes before the crew vote, as in the original (04 and 05); they were listed the wrong way round.

### Differences from the original

| Difference | Basis |
|---|---|
| The counts are cumulative: each one counts the students who fit all clues so far. In the original each clue is counted alone, so a later number can be higher (3, then 11) | DEF-010, DEC-010. A count that rises looks like a mistake and does not help to guess |
| The numbers of the class are in the picture and become paler when they no longer fit. The original shows only the clues | The whole class takes part, and the count can be checked by eye |
| The clue names the real range of roll numbers ("từ 1 đến 18") instead of "first half of the list" | Nobody knows by heart where the list has its middle, and with absent students it moves |
| With 8 students or fewer the first clue is only odd or even | With the range one student would often be left after the first clue |
| Letters follow the Vietnamese alphabet: A, Ă and Â differ, also D and Đ; tones do not count, so "Ánh" begins with A | REQ-059 does not say it |
| When only one student is left, the texts say so and invite the class to check the next clue and to call the name. The original goes on as if it were still open | A question whose answer everybody can see is not honest |
| One pack with two or three cards for two or three drawn students | Several picks were not tested in the original |
| One, two and three stars and own names for the levels instead of R, SR, SSR and five stars. They belong to the pack, are the same in every turn and are gone when it opens | DEC-002. No student is worth more than another one, and nothing recalls packs that are bought |
| No joking comments on a clue such as asking where everybody with this family name has gone | A clue speaks of the name of a child |
| The card shows no line about homework | Same reason |
| A ring of small stars instead of turning golden rays over the whole picture and lightning | DEC-002, DEC-011. Large rays that turn can flash |
| The turn takes exactly the time of the setting. In the original it takes 0.6 seconds more | The cards with the names are part of the turn |
| Own title, texts, pack and cards | DEC-002 |

### Not in this change

Other games. Clues that the teacher writes. Any value or collection of cards.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `game-scenes`: what the class sees in the card pack game (REQ-059).
- `game-stage`: the lobby lists nine games.

## Impact

- New: `src/games/card-pack.ts` with its test, `e2e/card-pack.spec.ts`.
- Changed: `src/games.ts` (one line in the list), `src/icons.tsx`, `src/games/tools.ts` (a helper moves there from `src/games/statues.ts`), `README.md`, and the tests that count the cards or name the number of a game.
- The scene contract, the sounds and the colors stay as they are. Family name and given name are taken from the full name. Stored data does not change. No new dependency.
