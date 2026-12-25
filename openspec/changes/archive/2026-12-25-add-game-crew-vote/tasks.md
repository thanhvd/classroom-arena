# Tasks

## 1. Turn

- [x] 1.1 Plan the votes (D1, D2); verify unit tests that the first double vote changes the lead, that all are within one vote before the last ones, and that the end has the drawn order without equal numbers
- [x] 1.2 Verify in unit tests over many turns that votes, place, robot, line and the way the candidates are found tell nothing, and that every student is a candidate equally often

## 2. Picture

- [x] 2.1 Draw ship, class, light, robots, cards, stars and signs (D3, D4, D5) and add the game to the list with its icon; verify the contract in `src/games.test.ts` and unit tests that find each part and the picked students at eight sizes
- [x] 2.2 Verify in unit tests that nothing marks a drawn student before the last double votes fly
- [x] 2.3 Keep the game within the limit for flashing (D6); verify browser tests that measure whole turns with 3, 4, 8, 12, 35 and 60 students, on 16:9 and 4:3 screens
- [x] 2.4 Look at pictures of whole turns with 1 to 60 students, both themes, wide, tall and small screens, 100 and 150% text

## 3. Integration checks

- [x] 3.1 Adapt the lobby tests to five games; add browser tests for result, length, reduced motion, leaving and small screens
- [x] 3.2 Break the code on purpose for each part of the picture, for the result and for early marks; verify that a test fails each time
- [x] 3.3 Update `README.md`; run typecheck, unit tests, the full browser suite on macOS and Linux and `openspec validate --all --strict`; list each scenario with its test in the change report
