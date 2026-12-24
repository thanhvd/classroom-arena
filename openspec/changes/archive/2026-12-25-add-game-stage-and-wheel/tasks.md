# Tasks

## 1. Data and rules

- [x] 1.1 Add the turn length with its check and default; verify unit tests for missing, wrong and valid values
- [x] 1.2 Let a window take over newer data on demand (D8); verify the existing storage tests and a new unit test

## 2. Games

- [x] 2.1 Add the contract and the list of games (D1, D2), and ten student colors; verify the contract test for every game, and theme tests for contrast, brightness and red
- [x] 2.2 Add the wheel (D6); verify unit tests that find the winner at the pointer for all class sizes, each winner, 1 to 3 winners and several canvas sizes, that the live name agrees at any time, and that all texts stay inside their sectors

## 3. Turn and stage

- [x] 3.1 Add the turn (D3, D4) and the stage with header, live name, scene, bar and progress; verify browser tests for start, second start, end, cancel, changes, class change, hidden page and open settings
- [x] 3.2 Show game cards in the lobby and connect opening, returning and focus; verify browser tests
- [x] 3.3 Add Space, the swipe and the guard against double clicks (D9); verify browser tests
- [x] 3.4 Add reduced motion (D5); verify a browser test that the picture changes only with the story text
- [x] 3.5 Add the turn length to the settings; verify browser tests for each length and after a reload

## 4. Result

- [x] 4.1 Add the result with its three actions (D8); verify browser tests for headings, names, recording with both values of no-repeat, going on until nobody is left, closing, focus, a second window, a deleted class and full storage

## 5. Fixes after the independent review

- [x] 5.1 Record only students still in the class and tell every fact in one message (D8); verify browser tests with a corrected name in both windows, an emptied list, refused writes, newer data and lost changes
- [x] 5.2 Drop the repeats of a held Enter key (D9); verify browser tests on card, result and name list
- [x] 5.3 Protect each picture from the one before, start a turn with the picture before it, and draw moving text from copies (D1, D2); verify contract tests, and measure pictures with 60 students before and after
- [x] 5.4 List earlier picks (D6); verify a unit test that each picked name is in the picture and pointer, picked sector and neighbors are free, in six sizes; look at screenshots
- [x] 5.5 Compute flashing over whole turns and make names, lines and marks faint while they pass quickly (D6); verify unit tests and compute again
- [x] 5.6 Leave out the live name before the last stop with reduced motion (D5), and draw again on a screen with another pixel ratio; verify browser tests
- [x] 5.7 Add tests for a turn that differs from the setting, the pixel ratio, and a class deleted under an open result

## 6. Integration checks

- [x] 6.1 Verify at 320 x 640, 568 x 320, 1280 x 720 and 1920 x 1080 that nothing is cut off and text sizes are reached; look at screenshots in both themes before, during and after a turn
- [x] 6.2 Update `README.md`; run typecheck, unit tests, browser tests and `openspec validate add-game-stage-and-wheel --strict`; list each scenario with its test in the change report
