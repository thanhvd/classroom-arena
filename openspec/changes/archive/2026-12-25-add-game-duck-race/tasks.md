# Tasks

## 1. Race

- [x] 1.1 Plan the ways of the ducks (D1, D2); verify unit tests for the finish order, for swimming forward only, and for the length at each setting
- [x] 1.2 Place rocks and whirlpools and let ducks swim around (D3); verify a unit test over several races
- [x] 1.3 Verify in unit tests over many races that the leader before the finish wins no more often than chance

## 2. Picture

- [x] 2.1 Draw river, ducks, hurdles, flames, list and signs (D4, D5) and add the game to the list with icon, sound and colors; verify the contract in `src/games.test.ts` and unit tests that find the winners in the last picture at eight sizes
- [x] 2.2 Verify in unit tests that nothing marks a winner before the finish
- [x] 2.3 Keep the race within the limit for flashing (D7); verify browser tests that measure whole turns with 3, 4, 8, 12, 35, 45 and 60 students, on 16:9 and 4:3 screens
- [x] 2.4 Look at pictures of whole races with 1 to 60 students, both themes, five sizes, 100 and 150% text

## 3. Integration checks

- [x] 3.1 Move helpers that two games need to one place; adapt the lobby tests to three games; add browser tests for result, length, reduced motion, leaving and small screens
- [x] 3.2 Break the code on purpose for the winners, early marks and the finish; verify that a test fails each time
- [x] 3.3 Update `README.md`; run typecheck, unit tests, the full browser suite on macOS and Linux and `openspec validate --all --strict`; list each scenario with its test in the change report
