# Proposal

## Why

In the four games that are ready the class follows figures or a wheel. A vote has another kind of suspense: numbers that everybody can read and compare, and a late vote that turns them around.

## What Changes

- A fifth game, "Robot bỏ phiếu": the whole class is on a spaceship. A light wanders through the class and finds four candidates, or five when three students are drawn. Each gets a card with number, full name and a funny line.
- Three robots throw stars. Each star is one vote and fills the card a little more. Then a star with "×2" counts double and changes the lead. The others catch up, all are within one vote again, and the last double votes decide.
- Those who are drawn step out into space, each with a large sign and the votes, in the order in which they were drawn. The story text names them.
- The lobby shows five cards, in the order of the original: marble race, shrinking zone, crew vote, wheel, duck race.

### Differences from the original

| Difference | Basis |
|---|---|
| The winners are drawn first, and the votes are made for them | MAP-01 |
| Robots elect somebody for an honor, a walk in space. In the original the crew accuses "suspects" and throws one out of the ship | In a class that would be public shaming by vote |
| The votes come from robots, never from a student or a "crew member" | No child should look for who has voted |
| The lines are about harmless things, such as the moon or a sandwich, and are given out by chance. In the original they accuse or defend | Each line must fit every student |
| The class sees how a light finds the candidates. In the original they are there at once | It is clear that everybody had the same chance |
| Four candidates when two are drawn | REQ-062 knows only the numbers for one and three. With four the cards are larger |
| With fewer students than that, all of them are candidates | There are no others |
| There are at least two double votes. The first one always changes the lead, the last ones go to those who are drawn. In the original there is one | With a single one the leader before it could never win, and a class would learn that |
| When two or three are drawn, there is a double vote for each of them, then one more for all but the last, and so on | So the votes give the order, and no two are equal |
| The first double vote comes a little after the middle of the turn. In the original it comes after three quarters | The others need time to catch up before the last ones |
| The turn begins with the light. In the original it begins with "lights out" and an "emergency meeting" | There is nothing to accuse anybody of |
| The class stands in rows, not around a table | 60 students need the room |
| The lines are on the cards from the first moment. In the original they come after 40% of the turn | There is more time to read them |
| The card itself fills up. In the original there is a thin bar in it | Names and lines can be larger |
| The names at the end are on signs and in the story text, which is there at once. In the original a line is typed letter by letter | It can be read longer, and screen readers get it as one text |
| The turn takes exactly the time of the setting. In the original it takes almost half a second more | The signs are part of the turn |
| Own title, texts, robots and helmets | DEC-002 |

### Not in this change

Other games. Votes by the class. New sounds. Other lines, or lines that the teacher writes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `game-scenes`: what the class sees in the crew vote (REQ-061, REQ-062).
- `game-stage`: the lobby lists five games.

## Impact

- New: `src/games/crew-vote.ts` with its test, `e2e/crew-vote.spec.ts`.
- Changed: `src/games.ts` (one line in the list), `src/icons.tsx`, `README.md`, and the tests that count the cards or name the number of a game.
- The scene contract, colors and sounds stay as they are. Stored data does not change. No new dependency.
