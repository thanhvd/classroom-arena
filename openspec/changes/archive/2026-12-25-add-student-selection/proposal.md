# Proposal

## Why

The app knows who is in a class, but not who can be called next. Before any game can be built, it needs one set of rules that decides fairly who is picked, remembers who has been called, and lets the teacher choose somebody on purpose.

## What Changes

- Turn size: 1, 2 or 3 students, chosen in the lobby or the settings.
- No-repeat: students who have been called wait until the list is reset. Can be turned off.
- The lobby shows how many students can be called, and why when it is nobody.
- Called list per class, with full names: put one student back, or reset the list after a question.
- Designation: the teacher names students for the next turn. Only the class settings show it.
- The draw itself, as tested logic without a screen. The first game, in the next change, uses it.

### Differences from the original

| Difference | Basis |
|---|---|
| Resetting the called list asks first | DEF-005, DEC-010 |
| The lobby has one count and says what it counts; the class selector has none | DEF-011, GAP-17 |
| Turn size reports its selected state to assistive technology | DEF-013 |
| No message appears when somebody is designated, because it would stay on screen after the settings are closed | DEC-001 |
| Fewer students left than the turn size: all of them are picked | DEC-006 |
| A designation ends when the class changes or when it exceeds a new turn size | Q-01 |
| Called students are listed with their roll number | Two students can have the same name |

### Not in this change

Games, the stage, starting a turn, the result, and marking students as called from it. Points and perks. What the next change has to connect is listed in design.md, D8. This includes the part of REQ-046 and DEF-006 that needs a turn: the message, and opening the settings, when a turn is requested and nobody is left.

## Capabilities

### New Capabilities

- `student-selection`: who can be picked and who is picked; turn size, no-repeat, called list and designation (REQ-026 to REQ-032, REQ-043 to REQ-049).

### Modified Capabilities

None. The new controls follow the existing requirements of `app-shell` and `local-persistence`, and `class-roster` already keeps history through roster and attendance changes.

## Impact

- Stored data gains two settings, a called list per class and a number of calls per student. The format version stays 1; data of changes 1 and 2 gets the defaults.
- New `src/selection.ts`. `src/state.ts`, `src/ClassTab.tsx`, `src/Drawer.tsx` and `src/Lobby.tsx` change.
- The drawer tab `Hiển thị` becomes `Hiển thị & luật`.
- No new dependency. No server.
