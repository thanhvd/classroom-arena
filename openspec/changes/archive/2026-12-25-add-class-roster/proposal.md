# Proposal

## Why

The app can store settings but has nobody to pick. Teachers need to enter their real classes quickly, from a pasted list or a school export, before any picking or game can be useful. This change adds classes, student names and attendance, and makes storage safe enough for that data.

## What Changes

- Several classes: create, switch, rename and delete. The lobby and the drawer both have a class selector.
- A sample class on first run, so the app can be tried at once.
- A roster per class: paste one name per line, import a file, or load 35 sample names.
- Attendance: mark students absent, or everyone present.
- The settings drawer gets two tabs, `Lớp học` and `Hiển thị`, and remembers the last one during a visit.
- Two open windows of the app follow each other and do not silently overwrite each other's data.
- Class data with a wrong structure counts as unreadable, so it is copied instead of dropped.
- The drawer shows that a copy of unreadable data exists.

### Differences from the original

| Difference | Basis |
|---|---|
| A new class starts empty; the sample is loaded by button | DEC-008 |
| Absences stay until cleared, and no text says "today" | DEC-007 |
| A blank class name is refused with a message | Q-04, DEF-007 |
| Semicolon files, a code column, split names and English headers are read correctly | DEF-003, DEF-004, GAP-20 |
| UTF-16 files are read; a file whose characters were lost is refused | Not observed in the original (UNK-09) |
| The app asks before any action that removes students or leaves out lines of a list, and lists them | DEF-005 |
| Students with the same name keep their history in list order | DEF-012 |
| Attendance shows the full name when a short name is not unique | GAP-01 |
| Own dialogs instead of the browser's | OPT-010 |
| Unsaved edits of a list survive closing the drawer | Own addition, small, protects a pasted list |

### Not in this change

Called list, designation, turn size, eligible counts, score export, and any screen that shows calls, points or perks.

## Capabilities

### New Capabilities

- `class-roster`: classes, student names, import from file and attendance (REQ-004 to REQ-020, REQ-023 to REQ-025).

### Modified Capabilities

- `app-shell`: the drawer has tabs and remembers the last one (GAP-19).
- `local-persistence`: class data with a wrong structure is unreadable data; windows do not overwrite each other, also after a failed save; the drawer shows existing copies.

## Impact

- Stored data gains `classes` and `activeClassId`. The format version stays 1: data saved by change 1 is read and gets the sample class.
- `src/state.ts`, `src/storage.ts`, `src/Drawer.tsx` and `src/Lobby.tsx` change; new files for roster logic, the class tab and dialogs.
- Existing browser tests that open the drawer now go to the `Hiển thị` tab first.
- No new dependency. No server.
