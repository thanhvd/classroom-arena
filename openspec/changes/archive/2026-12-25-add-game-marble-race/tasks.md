# Tasks

## 1. Race

- [x] 1.1 Add the course and the simulation (D2, D3); verify unit tests over many races for walls, gaps, resting marbles and the blocked course
- [x] 1.2 Give the drawn students the marbles that finish first (D1); verify unit tests for each winner, and for 1 to 3 winners in their order at each turn length
- [x] 1.3 Slow down leaders that get away and fit the race to the turn length (D4, D5); verify unit tests for changes of the order and for the length

## 2. Picture

- [x] 2.1 Draw course, marbles, map, list and board (D6) and add the game to the list with icon, sound and color; verify the contract in `src/games.test.ts` and unit tests that find the winners in the last picture at eight sizes
- [x] 2.2 Verify in unit tests that nothing marks a winner before the finish
- [x] 2.3 Keep white faint while it passes quickly (D7); verify browser tests that measure whole turns with 3, 12 and 60 students
- [x] 2.4 Look at pictures of whole races: a selection that has 3, 35 and 60 students, both themes, 1280 x 720, 1920 x 1080, 320 x 640 and 568 x 320 px, and 100 and 150% text

## 3. Integration checks

- [x] 3.1 Adapt the lobby test to two games; add browser tests for result, length, reduced motion, leaving and small screens
- [x] 3.2 Measure how long `prepare` and a picture take with 60 students at 20 seconds, also with a processor slowed down six times
- [x] 3.3 Update `README.md`; run typecheck, unit tests, the full browser suite on macOS and Linux and `openspec validate --all --strict`; list each scenario with its test in the change report
- [x] 3.4 Break the code on purpose for the winners, stuck marbles and early marks; verify that a test fails each time
