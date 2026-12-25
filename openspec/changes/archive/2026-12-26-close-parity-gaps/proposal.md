# Proposal

## Why

An audit against the original (97 requirements) found one requirement that is met only in part and three places in the app shell that cost a teacher time. The worst one comes at the end of every round: when everybody has been called, the settings open, but the reset is about four screens further down.

## What Changes

- When a turn cannot start because everybody has been called, the settings open at the called list, and its reset is in view without scrolling. The reset moves above the names of that list. When all are absent or the class is empty, the settings open at the attendance or at the name list.
- While the settings are open over a stage, a message lies at the lower edge, so that it does not cover the reset.
- The start button names the Space key in small letters, except where touch is the main way to point.
- Another tab of the settings starts at its top.
- The requirement about the turn length says what the games really do (see below). No game changes.

### Decision: story texts and the turn length (REQ-096)

REQ-096 and our own spec say that the story texts move in proportion to the turn length. In nine of the ten games the last text comes 1.2 to 1.4 seconds before the end at every length; only the wheel is strictly in proportion. This is wanted: a class needs the same time to read a name in a turn of 8 seconds as in one of 20. In proportion, a name that has 1.4 seconds in a turn of 20 would have about half a second in one of 8. So the spec is corrected, not the games: the length follows the setting, the texts keep their order, and the last one comes at least a second before the end.

### Differences from the original

| Difference | Basis |
|---|---|
| The last story text keeps a fixed time to be read | Decision above, REQ-096 |
| The key is named as `phím cách`, not in brackets behind the text, and is left out on touch devices | DEC-002, UI-008 |
| The settings open at the part that solves the problem. The original only shows a message | DEF-006 |
| No confetti with the result | Being called is not a win, and confetti would need its own limits for flashing |

### Not in this change

A name that starts with `=`, `+`, `-` or `@` keeps the apostrophe of the score file when that file is imported again. This is rare, and the app asks before it replaces a student.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `student-selection`: where the settings open when nobody can be picked, and where the reset stands.
- `game-stage`: the start button names its key; the sentence about story texts in "Turn length" is corrected.
- `app-shell`: a tab of the settings starts at its top.

## Impact

- Changed: `src/selection.ts`, `src/Drawer.tsx`, `src/ClassTab.tsx`, `src/Stage.tsx`, `src/styles.css`.
- The settings button opens the settings as before: on the last used tab, at its top, with the focus on the close button.
- No change of stored data, no new dependency.
