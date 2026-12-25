# Tasks

## 1. Data and rules

- [x] 1.1 Add `lastPerk` and the setting `perks` to the state, with defaults and checks, and let `markCalled` store a card (D3); verify unit tests for older data, values that are not allowed, a card, and no card
- [x] 1.2 Add the seven cards and the deal (D4, D5); verify unit tests that go through every possible deal and check the texts
- [x] 1.3 Deal at the start of a turn, choose once, and record the card (D2); verify unit tests for the setting at the start, a second choice, and the next turn

## 2. Interface

- [x] 2.1 Add the cards to the result (D6, D7); verify browser tests for hidden contents, choice, further clicks, a double click, group texts, keyboard, status area and reduced motion
- [x] 2.2 Add the switch to the settings; verify browser tests for off with reload, and a change during a turn
- [x] 2.3 Name the card in the message after recording; verify browser tests for record, going on, no choice, closing, a second window, a missing student, a deleted class and full storage

## 3. Integration checks

- [x] 3.1 Verify in browser tests at 320 x 640, 568 x 320 and 1280 x 720 px, before and after a choice, that nothing is cut off and every control can be reached; look at screenshots in both themes
- [x] 3.2 Update `README.md`; run typecheck, unit tests, the full browser suite and `openspec validate add-perk-cards --strict`; list each scenario with its test in the change report
