# Proposal

## Why

After a student is picked, the teacher needs a question to ask. Questions in maths, physics and chemistry hold formulas, which plain text shows badly on a projector. This change adds the store of questions and shows them properly formatted; change 7 (`add-oral-assessment`) then draws from it.

## What Changes

- The settings drawer gets a tab `Câu hỏi` with a form for a new question (subject, text, answer) and the list of questions, newest first.
- One bank for all classes, with five sample questions on first run.
- Formulas between dollar signs, bold, italic, code and line breaks in questions and answers.
- Questions from a file with a column `Câu hỏi`, and optionally `Môn` and `Đáp án`; other columns are named in the message.
- Delete one question, or replace all by the samples, after a question to the teacher.
- Question data with a wrong structure counts as unreadable, so it is copied instead of dropped.

### Differences from the original

| Difference | Basis |
|---|---|
| The app asks before a question is deleted or replaced by the samples | DEF-005, DEC-010 |
| HTML in a question is shown as typed. The original interprets simple tags and removes event handlers | REQ-042; no markup, no risk, and `**` and `*` give the same formatting |
| A formula that cannot be read shows its source text; an unknown command is red, as in the original | REQ-041 |
| Dollar signs of prices are not taken for formulas | Not observed in the original |
| Answers in the list are closed at first, because the settings are often open on the projector | The original's list does not show answers at all |
| Typed text survives closing the drawer, and a save that another window has prevented | As for name lists |
| Questions can be read from a file | OPT-005, import only |
| Own sample questions | DEC-002 |

### Not in this change

Drawing a question for a student, timer, points and grading (change 7). Editing a saved question (OPT-004), export (OPT-005), search and filter (OPT-006), images and links.

## Capabilities

### New Capabilities

- `question-bank`: questions, their import, and their safe formatting (REQ-033 to REQ-042).

### Modified Capabilities

- `local-persistence`: question data with a wrong structure is unreadable data, like class data.

## Impact

- Stored data gains `questions`. The format version stays 1: older data is read and gets the samples.
- New: `src/questions.ts`, `src/formula.tsx`, `src/QuestionText.tsx`, `src/QuestionTab.tsx`. Changed: `src/state.ts`, `src/sample.ts`, `src/Drawer.tsx`, `src/roster.ts` (shared file reading), `src/styles.css`, one message in `src/main.tsx`.
- Existing browser tests that count the drawer's tabs or walk through them now meet a third one.
- No new dependency. The content security policy is unchanged.
