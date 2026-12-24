# Tasks

## 1. State and storage

- [x] 1.1 Add classes, active class, sample class and their checks to the state (D1); verify unit tests for missing classes, each wrong structure, an unknown active class, a wrong `absent` value and unknown student fields that are kept
- [x] 1.2 Add functions to create, rename, delete and select a class, replace a roster and change attendance; verify unit tests, including history fields that survive and other classes that stay unchanged
- [x] 1.3 Make windows follow each other and check before saving (D9); verify unit tests for following, a late event, an unknown format, and cleared storage
- [x] 1.4 List copies of unreadable data; verify unit tests with none, several and denied storage

## 2. Names

- [x] 2.1 Clean names, derive short names and match rosters (D3, D4); verify unit tests for decomposed letters, invisible characters, number prefixes, duplicate names in both directions and non-unique short names
- [x] 2.2 Read pasted text and files (D5); verify unit tests for every shape in the spec, quotes, commas in names and a file with only headers
- [x] 2.3 Decode files (D6); verify unit tests for UTF-8 with and without mark, UTF-16 in both byte orders, bytes that are not text, lost letters and a file that is too large

## 3. Drawer frame

- [x] 3.1 Add tabs with keyboard control and a remembered tab; verify browser tests for reopening, reload and arrow keys, and that the existing drawer tests pass
- [x] 3.2 Show existing copies in the drawer; verify browser tests with a copy, after a reload, and without one
- [x] 3.3 Add the dialog component and share the double-click protection (D8); verify browser tests that Esc closes only the dialog, focus returns, and a double click does not confirm a removal

## 4. Classes

- [x] 4.1 Add the class selector to lobby and drawer; verify browser tests for switching in both places and after a reload
- [x] 4.2 Add create, rename and delete with their dialogs; verify browser tests for each, blank names, cancel, and the only class

## 5. Roster

- [x] 5.1 Add the name list with saving, question before removal and kept edits; verify browser tests for clean, messy and empty lists, 60 names, markup, duplicates, history, and closing the drawer
- [x] 5.2 Add import and sample names; verify browser tests with real files for each scenario and refusals that leave the roster unchanged

## 6. Attendance

- [x] 6.1 Add the attendance list; verify browser tests for marking, unmarking, clearing, another class, the next day, wording and history

## 7. Integration checks

- [x] 7.1 Verify in browser tests with two pages that windows follow each other, that a late window does not overwrite, and that a newer format is left alone
- [x] 7.2 Verify at 320 px and 1280 px with 60 students, very long names and 200% text that nothing is cut off, and that every control has a name; look at screenshots in both themes
- [x] 7.3 Update `README.md`; run typecheck, unit tests, browser tests and `openspec validate add-class-roster --strict`; list each scenario with its test in the change report

## 8. Findings of review 2

- [x] 8.1 Dialogs and import act only on their own class, and each window keeps its active class (items 1 and 9); verify browser tests with two windows for switching, deleting, importing and typing
- [x] 8.2 Report changes lost after a failed save and keep the names as text (item 3); verify unit tests and a browser test with two windows
- [x] 8.3 Read merged headers, more headers, numbered lists and headers inside pasted text without losing names, and show lines that are left out (items 2, 4 to 7); verify unit tests for each case of the review and a browser test of the question
- [x] 8.4 Give large files their own message, add the missing tests of item 11, and verify that breaking each fix makes a test fail
