# Design

## Context

A turn is one value (D3 of add-game-stage-and-wheel). `recordTurn` takes over data from other windows, checks who is still in the class, and calls `markCalled`, which makes one change of the state. Students are copied and never rebuilt, so a new field survives roster edits and older versions of the app. See proposal.md for motivation and specs/ for behavior.

## Goals / Non-Goals

**Goals:**

- A card cannot be stored without the call it belongs to, nor the other way round.
- Change 7 can add its question panel to the dialog without touching the cards.

**Non-Goals:**

- A general "part of the result" abstraction for change 7. It adds an element between cards and buttons.
- Effects of cards in the app.

## Decisions

### D1. One card for the whole turn

REQ-075 gives one chance per turn, and REQ-076 stores the card on each picked student. So a group shares its card, and the text above the cards says so.

- *One card for each student:* nine cards for three students do not fit a projector beside three long names, and it takes three times as long in class.

### D2. Deal and choice are part of the turn

`Turn` gets `cards` (three, or none when the setting was off at the start) and `perk` (the chosen one, or null). `startTurn` deals, `choosePerk` accepts only the first choice, `recordTurn` reads it. So "final" is decided in one place, the setting follows Q-06 without further code, and whatever ends the turn also ends its card.

Every choice makes a new turn value. The guard of the stage against the rest of a double click compares this value, so the second click after a choice is dropped, wherever it lands.

- *State inside the dialog component:* recording would need the card passed through the stage, and the guard would not know about it.

### D3. Stored with the call, in one change

`markCalled` gets the title and writes `lastPerk` together with the number of calls. All rules that recording has then hold for the card without own code:

| Case | Result |
|---|---|
| Closed, Esc, page closed or reloaded | Nothing stored |
| Record, or record and go on | Stored on every student who is still in the class |
| No card chosen | The earlier last card stays; it is the last one that was given |
| Another window has saved first | Its data is taken over first, then call and card are added |
| Class or student gone | Neither call nor card; the message names no card for them |
| Saving fails | In effect for this visit; "not saved" replaces the message that names the card |

- *Store when the card is turned over:* a turn that is closed without recording would leave a trace, and saving could fail behind the open dialog.

The title is stored, not an id: it is what the score file shows, and it stays right when a later version renames a card. Empty text means none, as for the answer of a question.

### D4. The deal

The first three cards of the existing Fisher-Yates shuffle, which uses `crypto.getRandomValues` without bias. `selection.ts` exports it.

### D5. Seven cards

| Original idea | Title | Text |
|---|---|---|
| Double points | Xin thêm điểm | Trả lời tốt thì được xin thêm điểm. Thầy cô quyết định. |
| Help from the class | Cả lớp góp ý | Được nghe cả lớp góp ý một lần trước khi trả lời. |
| Call an ally | Thêm người giúp sức | Được mời một bạn lên bảng làm cùng. |
| Half of the solution | Gợi ý bước đầu | Được thầy cô gợi ý bước làm đầu tiên. |
| Alone | Tự lực | Trả lời trọn vẹn mà không nhờ ai. |
| Immunity | Làm lại lần nữa | Nếu chưa đúng thì được trả lời lại một lần. |
| Pass on to a friend | Bạn trả lời thay | Được nhờ một bạn trả lời thay. Lượt này vẫn tính cho người được gọi. |

The texts name no "em", so they fit one student and a group.

### D6. Cards are buttons before and after the choice

After the choice they stay the same elements with `aria-disabled`, so the focus is not lost, and leave the Tab order, so that the next Tab leads to "Ghi nhận". Contents are not in the page before the choice, so neither a screen reader nor a look into the page gives them away.

One line above the cards is a status area. It holds the invitation first and the chosen card afterwards; the text of the card is in it for screen readers only, because everybody else sees it on the card.

- *Radio buttons:* arrow keys choose at once, which does not fit a final choice.

### D7. Look and motion

Three columns, and one column below 30rem. A closed card has the height of a short text, so that little moves. With cards, two or three names are a little smaller than without, but never below 48 px at 1280 px: at 1280 x 720 the buttons would otherwise lie below the edge. On wider screens the height limits the names, because laptops are wide and low. The contents turn in from the edge once, in 0.4 seconds, without a change of brightness beyond that of the card itself. With reduced motion there is no animation.

## Risks / Trade-offs

- [The dialog gets higher; on phones the buttons are further down] → The dialog scrolls as before, and cards can be turned off.
- [A click meant for the game can hit a card when the result opens] → The guard drops the rest of a double click. A single late click could already hit "Ghi nhận"; a card is the smaller harm, because nothing is stored by it.
- [An old window of the app records a turn for a student who has a card] → It copies the field it does not know.

## Migration Plan

Older data gets no last cards and the switch on. Going back to change 5 keeps both fields, because it does not touch what it does not know.
