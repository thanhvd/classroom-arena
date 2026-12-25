# Design

## Context

A turn is one value (D3 of add-game-stage-and-wheel) that ends when the result closes. `recordTurn` takes over data from other windows first and then makes one change of the state, which the saving effect writes at once. `stored` holds the state that is really in the storage. Messages lie behind the open result. See proposal.md for motivation and specs/ for behavior.

## Goals / Non-Goals

**Goals:**

- Points cannot be counted twice, by construction and not by bookkeeping.
- What the result says about points comes from the data, not from the click.
- Change 8 finds one place for the sound of the clock.

**Non-Goals:**

- A history the teacher can look at. The stored grades would allow it (OPT-009).
- Column mapping, other formats or other separators for the score file.

## Decisions

### D1. Points are stored as one grade for each turn

`Turn` gets a random `id`. A student has `grades`, a record from turn id to points; the total is their sum. Giving a grade writes `grades[turn.id] = points`.

| Case | Why it is right |
|---|---|
| Same grade again, double click, held key | Writes the same value |
| Another grade (DEC-003) | Replaces the value; no need to know what the first one added |
| Another window graded the same student | Another turn id, so both count |
| Grade was not saved and then lost to another window's data | The entry is gone with it; a new grade adds in full |
| Try again after a failed save | Same change once more, saved now |

- *A total and the difference to the last grade:* the turn would remember what it has added, but newer data of another window can have dropped exactly that. The next grade would then take away points that were never there.

One entry has about 30 bytes. 35 students with 40 grades each in a year need 42 kB of the 5 MB.

Points of a wrong structure make the data unreadable, like a wrong class: a default would erase them, and the copy keeps them.

### D2. The result reads what became of a grade

`turn.grade` is the last grade the teacher chose. A computed value compares it with two states: `appState` (in effect) and `stored` (in the storage). Each picked student is saved, in effect but not saved, lost, or no longer in the class. The texts in the result, the pressed grade, the label of the closing button, the text about the card and the message after closing all come from this one value. So they also change when another window changes the data later. The card has its own comparison, because it can be refused after the points were saved. An earlier grade of the turn that is still stored is read the same way.

When another window empties the storage, `stored` becomes a state without classes and questions, while `appState` stays. If another window then saves first, its data replace what is open here, and this window reports a loss even if both held the same: it cannot know that.

- *Text from the return value of the grading function:* right at the click, but wrong as soon as another window deletes the class or replaces unsaved points.

### D3. Grading follows the rules of recording

`giveGrade` first takes over newer data, then changes only students who are still in the class, in one change together with the title of the chosen card. A card chosen after the grade runs the same function again, so it is stored too. Recording is unchanged and does not touch points.

### D4. Question in the turn, clock and answer in the panel

`turn.question` holds the whole question, so another window can delete it from the bank. Every draw makes a new turn value, so the guard of the stage drops the rest of a double click. "Another question" leaves out all questions with the same text, because an import can bring a question in twice.

The clock is a component with its own state and the question as its key: a new question gives a new clock, and closing the result removes it with its timer. That is Q-02 without further code.

### D5. The clock measures

While running it knows the moment of its end on `performance.now()`, which no change of the system clock moves. One `setTimeout` waits for the next full second and shows what is left until that moment. A late or missing step therefore corrects itself.

- *`setInterval`:* drifts, and stops being true in a hidden tab.
- *The animation loop of the turn:* waits in hidden tabs on purpose.

**For change 8:** the step function in `Clock` (`src/QuestionPanel.tsx`) runs once for every second, so the sound for the last five seconds and the end belongs there. In a hidden tab steps can be missed; the last one always comes.

### D6. Question view

The question joins the dialog between cards and buttons, and everything else gives way: names stand side by side and smaller, the heading stays for screen readers only, and cards shrink to one line with their titles. The text of the chosen card stands in the line above. The dialog becomes a column in which only the question area shrinks and scrolls; it keeps a minimum height, below which the dialog scrolls as a whole (phones, low screens).

- *Question instead of the cards:* students who have not chosen yet would lose their card, or the teacher needs a way back.
- *Two columns:* at 1280 px the question lines get short and formulas do not fit.

"Bốc câu hỏi" disappears after the first draw, so the focus goes to the question area, which also makes the arrow keys scroll it. "Đổi câu" stays and keeps the focus.

### D7. Without sound

In the last five seconds the clock turns into a filled block in the danger color; at the end the same block says "Hết giờ!" and the frame of the question takes that color. Nothing blinks.

### D8. Score file

Own few lines: UTF-8 with a mark, `;`, CRLF, quotes where needed. Excel splits a `.csv` by the list separator of the system, which is `;` with Vietnamese settings.

- *`sep=;` as first line:* works with every setting, but Excel then ignores the byte-order mark and breaks accents, and other programs show the line as data.
- *Comma, like the original:* everything lands in one column with Vietnamese settings.

With English settings a semicolon file opens in one column. The text beside the button says how to split it.

Against formulas, an apostrophe is put before `=`, `+`, `-` and `@` at the start of a cell, and also after a comma or semicolon inside it, with quotes or spaces between them or not: with another list separator Excel would start a new cell there and drop the quotes. The apostrophe is visible in Excel; no other way works in every program. The full-width forms of these signs count too.

File name: signs that Windows refuses and spaces become `_`, at most 60 characters of the class name, which stay below the 255 bytes Linux allows.

### D9. Copies of unreadable data

`latestCopy` becomes `unreadableCopies`, a list with key and time. The drawer lists them with two buttons each. Times go down to the millisecond, because that is the key and no two copies share it. Entries without a readable time are left out. The file is `.txt`, because the content is damaged by definition and every computer opens text.

## Risks / Trade-offs

- [The class sees who gets how many points] → As in the original. Totals are shown nowhere on the screen.
- [A teacher grades, closes, and expects the turn to be recorded] → Said in the result, on the button and in the message.
- [Excel with English settings shows one column] → Text beside the button. Not checked with a real Excel.
- [An older version of the app is open in another window] → It copies fields it does not know.
- [The file with names stays in the download folder of a shared computer] → Text beside the button.

## Migration Plan

Older data has no points and gets 60 seconds. Going back to change 6 keeps both fields, because it does not touch what it does not know.
