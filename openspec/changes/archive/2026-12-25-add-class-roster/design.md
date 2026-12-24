# Design

## Context

Change 1 left one state signal saved by one effect, a drawer without tabs, and a message area outside everything inert. This change puts the first data into that state whose loss would hurt a teacher. Later changes add the called list, points and perks to the same student record.

## Goals / Non-Goals

**Goals:**

- A student record that later changes can extend without a migration.
- One way to read names, for pasted text and files alike.
- One way to ask, for every action that needs an answer.

**Non-Goals:**

- Fields, types or screens for calls, points and perks.
- Column mapping or a preview before import (OPT-007), Excel files (.xlsx), older Vietnamese code pages.
- Merging changes of two windows. One of them is refused, with a message.
- An action for copies of unreadable data, such as download or delete.

## Decisions

### D1. Smallest student record

```ts
interface Student { id: string; name: string; absent: boolean }
interface SchoolClass { id: string; name: string; students: Student[] }
interface AppState { version: 1; settings; classes: SchoolClass[]; activeClassId: string }
```

History (REQ-013, REQ-025) survives because the *whole record* is carried over: a roster change reuses the matched record, attendance copies it with one field changed, and reading keeps fields it does not know, as change 1 already does. `calledCount`, `score` and `lastPerk` are therefore not declared here. The change that first writes a field declares it with its default. Tests store records with these three fields and check that they survive.

- *Declare them now:* three fields nothing writes or shows, and a guess about their shape.
- *Roll number, short name:* derived from position and name, not stored.

Ids are random (`crypto.getRandomValues`, which also works on a plain-HTTP school server, unlike `randomUUID`). Ids made from names, as in the original, would tie history to spelling.

### D2. Color follows the position (GAP-04)

The change that first shows a student color derives it from the position in the roster, one of ten. Nothing is stored. Neighbors always differ and the ten colors are used evenly; with colors bound to the student, a list after several edits would have clusters. The price is that a color can change when the teacher edits the list, which happens rarely and never during a turn. No screen of this change shows a color, so there is no code and no requirement for it yet.

### D3. Name form per place (GAP-01)

| Place | Form | Change |
|---|---|---|
| Name list, questions before removal | Full | This one |
| Attendance | Roll number and short name; full when the short name is not unique in the class | This one |
| Called list, result, score file | Full | Theirs |
| Games | Decided by each game; the short form is available | Theirs |

Two students called "Bảo Long" side by side are common, and a touch screen has no tooltip to tell them apart. So a non-unique short name gives way to the full one.

### D4. Name matching

Names are cleaned once, when they enter: Unicode NFC, invisible format characters removed, white space collapsed. After that, equal means equal text. Case and spelling variants (hòa / hoà) remain different, since both can be two real students.

Matching goes through the new list in order and takes the first unused student with that name. This answers DEF-012: with two "Trần An", the first keeps the first one's history. If one is dropped, it is the later one, and the question shows the roll number. The app cannot know which of the two a teacher deleted from a text; the question makes the outcome visible.

A corrected spelling counts as a removed and a new student, and the question says so before history is lost.

### D5. One reader for pasted text and files

Text becomes rows of cells, then names. In pasted text only tabs separate cells and a line without a tab is always one name, so commas, semicolons and quotes stay in names. Files try tab, semicolon and comma; the separator that gives the name header the most cells wins.

1. **Header:** the first row with a known name header, or one that starts with a roll-number header such as `STT`. Headers are compared without accents, case and signs. In pasted text a header of a single cell counts only in the first line.
2. **Above the header:** titles, in a file. In pasted text these lines stay names, so a header in the middle of a list deletes nobody.
3. **Name columns:** a full-name column, otherwise family, middle and given name joined in that order. A blank header right after the full name always belongs to it, because school forms merge that header over two columns; a cell without letters is ignored.
4. **Roll numbers:** when the list has such a column and it is used, only rows with a number are students. This leaves out totals, signatures and a second header row.
5. **No known name header:** in each row, the first cell that has a letter and is not a code or an address. The next column is joined when every cell in it is a single word and most of them differ, unless it holds nothing but the usual words for gender or `Kinh`.

Below a header, every line that has text but gives no student is listed in the question of D7. Rule 4 can therefore leave out a student whose number is missing, but not unseen. For a file whose header is a single cell, the lines above it are listed too.

- *Word lists for totals and signatures:* never complete, and could hit a real name.

Known limit: rule 5 is a guess for a few rows. Its result shows in the name list at once.

### D6. File encodings

The byte-order mark selects UTF-16; everything else must be valid UTF-8, otherwise the file is refused. Guessing an older code page could store wrong names without anybody noticing. Excel's plain "CSV" can also replace Vietnamese letters by `?`, which is valid UTF-8, so a `?` in an imported name refuses the file too. Files over 1 MB are refused with their own message, without reading them; a class list has a few kilobytes.

### D7. Ask before, not undo after

All actions that remove students use one question before they happen: save, import, sample, delete class.

- *Undo afterwards:* needs a stored earlier state, a control in a message that disappears and cannot take clicks, and rules for changes made in between. REQ-008 asks for a confirmation anyway.
- *Asking every time:* teaches people to click through. The app asks only when somebody would be removed, unsaved text replaced, or a line of the list left out (D5), and lists them.

### D8. Native `<dialog>` for questions and names

`showModal()` gives focus handling, Esc, blocking of everything behind it and focus return. Change 1 rejected it for the drawer because messages from inside would not be announced (its D4). That does not apply here: a dialog reports its own error inside, and other messages come when it closes. Cancel comes first, so it has the initial focus in a question. The drawer ignores Esc while a dialog is open.

A dialog stays with the class it was opened for and looks it up again when the teacher confirms. If the class is gone, nothing happens and a message says so. The question about a name list closes with its class. An import checks after reading the file that its class is still open.

The protection against the second half of a double click moves from the drawer into a shared hook and also covers dialogs, where it could confirm a removal.

### D9. Windows

The state is one value, so windows can only replace each other's data as a whole.

- **Follow:** the browser's `storage` event brings in what another window saved.
- **Check:** the event can be late, for example in a background tab. Before each save the stored text is compared with what this window last read or wrote. If it differs, the window takes over the stored state and reports that its own change was not made.
- **Unknown format:** the window stops saving until it is reloaded. On reload the rules for unreadable data apply.
- **Missing data** (the teacher cleared it) is no conflict; the next change saves this window's state.

- **Active class:** stored, for the next visit, but each window keeps its own while that class exists. Following it would change the class under the teacher's hands, move the focus out of a text field, and later switch classes during a turn.
- **After a failed save:** newer data from another window replaces the unsaved state, and the window says so. A name list stays a draft until it is known to be in the storage, so its text survives in the field. Refusing to follow instead would leave two versions that nobody can merge.

Unsaved text of a name list stays in its window.

### D10. Success message before the change

A new message replaces the one on screen, and a failed save reports at once. Actions therefore show "saved" first and change the state after, so that a failure has the last word.

### D11. Spelling services

Browsers can send text fields to an online spelling service. Fields for names turn spell checking off, because "nothing leaves the device" includes this path, which the content security policy does not cover.

## Risks / Trade-offs

- [A window that is out of date loses its last change] → The message says so; one click is cheaper than a wrong merge.
- [Import reads a wrong column] → The names appear in the list at once, and students are not removed without a question.
- [A corrected spelling loses history] → The question lists the student as removed. A "rename student" action can follow if teachers need it.
- [Copies of unreadable data stay, with names of minors] → The drawer now shows that they exist. Removing them needs its own decision.

## Migration Plan

Data from change 1 has no `classes` and gets the sample class. Going back to change 1 keeps the class data, since it does not touch unknown fields.
