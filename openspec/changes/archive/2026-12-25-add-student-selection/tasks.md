# Tasks

## 1. State

- [x] 1.1 Add turn size, no-repeat, called list and number of calls with their checks (D1, D2); verify unit tests for missing, wrong and valid values, and that the existing tests pass
- [x] 1.2 Add functions to count a turn, put a student back and reset the list; verify unit tests that history, other students and other classes stay the same

## 2. Rules

- [x] 2.1 Add eligible students, called students and the reason for nobody (D1, D3); verify unit tests with absent, called and removed students and with both values of no-repeat
- [x] 2.2 Add the draw (D4, D5); verify unit tests for exact fairness, 35 students, biased values, small pools, designated students and their order
- [x] 2.3 Add the designation and the effect that ends it (D6); verify unit tests for each cause, including changes from another window

## 3. Lobby and settings

- [x] 3.1 Add the turn size to lobby and drawer and the no-repeat switch (D3); verify browser tests that both controls agree and survive a reload and a class change
- [x] 3.2 Show in the lobby how many can be called, or why nobody can; verify browser tests for each count and reason

## 4. Class settings

- [x] 4.1 Add the called list with restore and reset; verify browser tests for order, names, history, question, double click, focus, name list, attendance and a second window
- [x] 4.2 Add the designation (D6, D7); verify browser tests for limits, canceling, reload, storage, a second window, and that the lobby looks the same

## 5. Integration checks

- [x] 5.1 Verify at 320 px, also with 200% text, and at 1280 px with 60 students and very long names that nothing is cut off, and that every control has a name; look at screenshots in both themes
- [x] 5.2 Update `README.md`; run typecheck, unit tests, browser tests and `openspec validate add-student-selection --strict`; list each scenario with its test in the change report
