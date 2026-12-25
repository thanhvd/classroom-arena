# Tasks

## 1. Data

- [x] 1.1 Add questions, the five samples and their checks to the state (D5); verify unit tests for missing, empty and each wrong structure, and unknown fields that are kept
- [x] 1.2 Add functions to add, delete and replace questions, with cleaning, the required text and the default subject; verify unit tests, including classes that stay unchanged
- [x] 1.3 Read questions from files (D7); verify unit tests for each separator, a single column, quotes, line breaks, missing and English headers, rows without a question and lost letters, and that the roster tests still pass

## 2. Formatting

- [x] 2.1 Write the formula parser (D1, D2); verify unit tests for each group of the table, every symbol, unknown commands, each kind of broken structure, and the limits
- [x] 2.2 Write the text formatting (D3, D4); verify unit tests for formulas, money, bold, italic, code, unpaired signs, and markup as text

## 3. Question tab

- [x] 3.1 Add the tab with form, list and answers; verify browser tests for adding, blank text, default subject, reload, class switch, closed answers, field attributes and the kept text, and that the drawer tests pass with three tabs
- [x] 3.2 Add delete, samples and file import with their questions and messages; verify browser tests for confirming, declining, focus afterwards and every refused file

## 4. Integration checks

- [x] 4.1 Verify in browser tests with two windows that a deleted question, a late save and a failed save behave as specified, and that wrong question data is copied
- [x] 4.2 Verify in browser tests that markup creates no element, request or script, and that formulas reach the accessibility tree with structure
- [x] 4.3 Verify at 320 px, with 200% text, and at 1280 px that only wide formulas scroll, and measure 500 questions; look at screenshots in both themes
- [x] 4.4 Update `README.md`; run typecheck, unit tests, the full browser suite and `openspec validate add-question-bank --strict`; list each scenario with its test in the change report

## 5. Corrections after the review

- [x] 5.1 Read quoted cells in linear time for name and question files (D7); verify unit tests with both kinds of files that froze the page, a speed test with repeated signs, and a browser test
- [x] 5.2 Keep the dollar signs of prices (D3); verify unit tests for each price and for formulas behind numbers
- [x] 5.3 Keep columns in place behind a blank first header, know more names for answers, name columns that are left out, and refuse a file only when several letters are lost (D7); verify unit tests and a browser test for the message
- [x] 5.4 Add the missing school notation (D1); verify unit tests for each, and browser tests for the condition below a limit and for marks that are painted in full
- [x] 5.5 Do not bring back a deleted question (D6); verify browser tests with and without a failed save, the same file chosen twice, and the hint as description of the fields
