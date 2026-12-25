# Tasks

## 1. Turn

- [x] 1.1 Plan rounds, tries, clouds and greetings (D1, D2, D5); verify unit tests for their order and distance, and for counts that agree with the picture
- [x] 1.2 Verify in unit tests over many turns that everybody is left equally often, and that neither the tries, the clouds nor a place tell who is drawn

## 2. Picture

- [x] 2.1 Draw disc, pillars, beam, satellite, ray, cloud, log, panel and signs (D3, D4), and add the game to the list with its icon; verify the contract in `src/games.test.ts` and unit tests that find each part and the drawn students at eight sizes
- [x] 2.2 Verify in unit tests that turns with the same dice and another result have equal pictures, sounds and texts until the ray leaves for the drawn student
- [x] 2.3 Keep the game within the limit for flashing; verify browser tests that measure whole turns with 3, 4, 8, 12, 35 and 60 students, on 16:9 and 4:3 screens
- [x] 2.4 Look at pictures of whole turns with 1 to 60 students, both themes, wide, tall and small screens, 100 and 150% text

## 3. Lobby

- [x] 3.1 Widen the lobby and add the hint (D7); verify browser tests for all ten cards at 1920 x 1080 and for the hint at 1366 x 768, 1280 x 720, 1024 x 768 and 390 x 844, on low screens and with large text, for the page behind the open settings, which depend on neither font nor text width

## 4. Integration checks

- [x] 4.1 Adapt the lobby tests to ten games; add browser tests for result, length, reduced motion, leaving and small screens
- [x] 4.2 Break the code on purpose for each part of the picture, for the result, for early marks and for the hint; verify that a test fails each time
- [x] 4.3 Update `README.md`; run typecheck, unit tests, the full browser suite on macOS and Linux and `openspec validate --all --strict`; list each scenario with its test in the change report
