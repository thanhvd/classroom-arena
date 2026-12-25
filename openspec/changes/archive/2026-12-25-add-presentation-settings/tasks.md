# Tasks

## 1. Settings

- [x] 1.1 Add the seven settings with defaults and checks; verify unit tests for older data and values that are not allowed
- [x] 1.2 Add their controls to the drawer and the sound button to the toolbar; verify browser tests for saving, names and states

## 2. Sound and voice

- [x] 2.1 Add sound, cues in the scene contract and following a turn (D1, D2, D4); verify browser tests for a whole turn, sound off, a refusing browser, and silence after each way to end or stop a turn
- [x] 2.2 Add the voice (D3); verify browser tests for opening and names, no early name, online voices, late voices and a missing voice
- [x] 2.3 Add ticks and stops of the wheel and the sounds of the answer clock; verify unit tests for the ticks and browser tests for the clock
- [x] 2.4 Verify in a browser test with the real audio of the browser that a sound comes out and ends at once

## 3. Picture

- [x] 3.1 Add shake and flash to the painter with their limits (D5); verify unit tests for strength, limit and calm variants
- [x] 3.2 Measure flashes over whole turns; verify a browser test with the strongest effects and that the measurement finds a picture that does flash
- [x] 3.3 Let the app's option reduce motion like the system's (D8); verify the existing tests for both sources

## 4. Text size and margin

- [x] 4.1 Add text size and margin (D6, D7); verify browser tests for the real factors and the distances
- [x] 4.2 Verify in browser tests that nothing is cut off and each control can be reached at 320 x 640, 1280 x 720, 1536 x 730 and 1920 x 1080 px at 125 and 150%, with and without margin; look at screenshots in both themes

## 5. Integration checks

- [x] 5.1 Update `README.md`; run typecheck, unit tests, the full browser suite on macOS and Linux and `openspec validate --all --strict`; list each scenario with its test in the change report
- [x] 5.2 Break the code on purpose for the rules about online voices, silence and early names; verify that a test fails each time

## 6. Findings of the review

- [x] 6.1 Keep the size of the picture and its labels at 125 and 150%, and limit small screens to 125% (D6); verify browser tests that measure the names in the picture, and the stage tests at 320 x 640 and 568 x 320 px
- [x] 6.2 Keep cards, grades and last buttons in view with large text (D6); verify a browser test for one to three students at 1280 x 720 and 1536 x 730 px, with and without margin
- [x] 6.3 Measure flashes in a third of the viewport, also at 1920 x 1080 px, and limit the way of a shake (D5); verify unit and browser tests
- [x] 6.4 Let the clock finish when the pause comes too late, and do not stop a sentence that is over (D3); verify browser tests for both
- [x] 6.5 Add tests for the breakages that nothing noticed; verify that each breakage makes a test fail
