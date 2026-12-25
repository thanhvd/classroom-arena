# Tasks

## 1. Data and rules

- [x] 1.1 Add `grades` and the setting `answerSeconds` to the state, with defaults and checks (D1); verify unit tests for older data, a setting that is not allowed, and damaged points
- [x] 1.2 Add turn id, question draw and grading to the turn, and the computed fate of a grade (D2 to D4); verify unit tests for the fair draw, another question, a duplicate, an empty bank, a replaced grade, a lost grade and a card chosen after the grade
- [x] 1.3 Write the score file (D8); verify unit tests that read it back, for formulas, signs of the format and file names
- [x] 1.4 List and delete copies of unreadable data (D9); verify unit tests

## 2. Question view

- [x] 2.1 Add the question panel with draw, change, answer and empty bank (D4, D6); verify browser tests for each scenario
- [x] 2.2 Add the clock and its setting (D5, D7); verify browser tests with a controlled clock for pause, missed steps, last seconds, end and closing
- [x] 2.3 Add grading with its texts, the closing button and the message (D2, D3); verify browser tests for one and three students, a second grade, closing, failed saving, a second window, a missing student and a deleted class

## 3. Settings

- [x] 3.1 Add the score file to the class tab; verify a browser test that reads the downloaded bytes with its own parser
- [x] 3.2 Let the drawer download and delete copies; verify browser tests

## 4. Integration checks

- [x] 4.1 Verify in browser tests at 320 x 640, 568 x 320, 1280 x 720 and 1536 x 730 px that the question view fits; look at screenshots in both themes with one and three students
- [x] 4.2 Update `README.md`; run typecheck, unit tests, the full browser suite and `openspec validate add-oral-assessment --strict`; list each scenario with its test in the change report

## 5. Review

- [x] 5.1 Fix the findings of the review about saved, lost and earlier grades, equal names, emptied storage, copies of one second, the first question for screen readers, and formulas behind quotes; verify a test for each that fails without the fix
