# Tasks

## 1. Turn

- [x] 1.1 Plan signals, ways, stops of the light and landings (D1, D2, D3, D6); verify unit tests for the order and distance of the signals, for forward movement and for a light that has been on each of the four
- [x] 1.2 Verify in unit tests over many turns that everybody is among the four equally often, and that neither ways, places nor the light tell who is drawn

## 2. Picture

- [x] 2.1 Draw figures, line, sign, light, butterfly and signs (D4, D5), add the sound, and add the game to the list with its icon; verify the contract in `src/games.test.ts` and unit tests that find each part and the drawn students at eight sizes
- [x] 2.2 Verify in unit tests that turns with the same dice and another result have equal pictures, sounds and texts until the last flight
- [x] 2.3 Keep the game within the limit for flashing; verify browser tests that measure whole turns with 3, 4, 8, 12, 35 and 60 students, on 16:9 and 4:3 screens
- [x] 2.4 Look at pictures of whole turns with 1 to 60 students, both themes, wide, tall and small screens, 100 and 150% text

## 3. Integration checks

- [x] 3.1 Adapt the lobby tests to eight games; add browser tests for result, length, reduced motion, leaving and small screens
- [x] 3.2 Break the code on purpose for each part of the picture, for the result and for early marks; verify that a test fails each time
- [x] 3.3 Update `README.md`; run typecheck, unit tests, the full browser suite on macOS and Linux and `openspec validate --all --strict`; list each scenario with its test in the change report
