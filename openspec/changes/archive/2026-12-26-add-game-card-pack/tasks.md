# Tasks

## 1. Clues

- [x] 1.1 Take the clues from number and name (D2); verify unit tests with gaps, one-word names, additions after a name, Vietnamese letters and decomposed text
- [x] 1.2 Count who fits (D3); verify in a unit test for each student of classes from 1 to 60 that the counts equal a count by hand from the words in the picture

## 2. Turn and picture

- [x] 2.1 Plan the times and write the texts (D4, D6); verify unit tests for length, distances, sounds and texts, also when one student is left early
- [x] 2.2 Draw pack, class, cards and names (D5), and add the game to the list with its icon; verify the contract in `src/games.test.ts` and unit tests that find each part at eight sizes
- [x] 2.3 Verify in unit tests that results with equal clues have equal pictures, sounds and texts until a clue or a name differs (D1)
- [x] 2.4 Measure whole turns for flashing; verify browser tests with 3, 4, 8, 12, 35 and 60 students, on 16:9 and 4:3 screens
- [x] 2.5 Look at pictures of whole turns with 1 to 60 students, both themes, wide, tall and small screens, 100 and 150% text

## 3. Integration checks

- [x] 3.1 Adapt the lobby tests to nine games; add browser tests for result, absent students, length, reduced motion, leaving and small screens
- [x] 3.2 Break the code on purpose for each part of the picture, for the result and for early marks; verify that a test fails each time
- [x] 3.3 Update `README.md`; run typecheck, unit tests, the full browser suite on macOS and Linux and `openspec validate --all --strict`; list each scenario with its test in the change report
