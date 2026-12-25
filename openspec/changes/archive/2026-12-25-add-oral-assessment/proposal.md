# Proposal

## Why

Being picked is only the start of an oral test. The teacher then needs a question, a clock and a place for the points, and at the end of the week a table to copy into the school's records. The bank from change 5 and the result from change 6 are ready for this.

## What Changes

- The result can draw a random question from the bank, change it, and show the suggested answer on request.
- A clock for the answer starts, pauses and goes on when the teacher says so. Its length is a setting: 30, 60 or 90 seconds.
- The teacher gives 10, 8 or no points to all picked students with one click. The points are saved at once, together with the chosen card, and stay when the result is closed without recording.
- The class tab writes a score file that opens in Excel with Vietnamese settings.
- The settings drawer lets the teacher download and delete copies of unreadable data, because they can hold names of minors.

### Differences from the original

| Difference | Basis |
|---|---|
| A second grade in the same turn replaces the first | DEC-003, DEF-001 |
| The clock stops when the result closes | Q-02, UNK-10 |
| Whether points were saved is shown inside the result, and only what is really in the storage is called saved | UNK-08, build report 4 |
| Closing says before and after that the points stay but the turn is not recorded | DEC-004 |
| The score file uses semicolons, because Excel with Vietnamese settings expects them. The original uses commas | REQ-022 |
| Cells that Excel would run as a formula are made harmless | UNK-09 |
| Own wording for buttons, columns and messages | DEC-002 |

### Not in this change

Sound and voice (change 8). Other point values, points for single students of a group, taking points back other than by the grade without points, a history with dates (OPT-009), a filter by subject (OPT-006). Points on the screens of the app: they are in the score file only.

## Capabilities

### New Capabilities

- `oral-assessment`: question draw, answer clock, suggested answer, grading and the score file (REQ-021, REQ-022, REQ-078 to REQ-087).

### Modified Capabilities

- `turn-result`: closing keeps points that were given; grading stores the chosen card; cards and names take less room while a question is open.
- `local-persistence`: copies of unreadable data can be downloaded and deleted.

## Impact

- Stored data gains `grades` for each student and the setting `answerSeconds`. The format version stays 1: older data is read, and gets no points and 60 seconds.
- New: `src/QuestionPanel.tsx`, `src/scores.ts`, `src/download.ts`. Changed: `src/turn.ts`, `src/state.ts`, `src/questions.ts`, `src/storage.ts`, `src/Result.tsx`, `src/ClassTab.tsx`, `src/Drawer.tsx`, `src/styles.css`.
- No new dependency.
