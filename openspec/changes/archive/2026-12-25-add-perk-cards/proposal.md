# Proposal

## Why

Being picked is unpleasant for many students. A card that allows them something, such as a hint or a second try, turns the moment into part of the game. The result dialog from change 4 has room for it, and the score file of change 7 lists the last card of each student.

## What Changes

- The result offers three face-down cards with three different contents out of seven. The picked students choose one; the other two are turned over as missed.
- With two or three picked students there is one card for all of them, and the dialog says so.
- The chosen card is stored as the last card of each student when the turn is recorded, and only then.
- A switch in the settings, on at first, leaves the cards out.

### Differences from the original

| Difference | Basis |
|---|---|
| Own name (`thẻ may mắn`), own seven titles and texts | DEC-002, Q-07 |
| The card about points says that the teacher decides. The original promises points that never come | DEC-005, DEF-002 |
| The card about immunity becomes a second try, because a student who draws it is still counted as called | DEC-005, EVID-125 |
| The choice is announced inside the dialog. The original's message lies behind it | Build report 4 |
| The dialog says that the card counts for all picked students and is saved with the turn | The original does not say either |

### Not in this change

Questions, timer, points, grading and the score file (change 7). REQ-076 also stores the card when the teacher grades; change 7 settles that part. Any effect of a card in the app (DEC-005). Editing the cards. Showing the last card in the class settings: the original shows it only in the score file.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `turn-result`: cards in the result, their choice, their storage and the switch for them (REQ-074 to REQ-077); the result with cards fits every supported screen.

## Impact

- Stored data gains `lastPerk` for each student and the setting `perks`. The format version stays 1: older data is read, and gets no card and the switch on.
- New: `src/perks.ts`. Changed: `src/turn.ts`, `src/state.ts`, `src/selection.ts` (shares its shuffle), `src/Result.tsx`, `src/Drawer.tsx`, `src/styles.css`.
- Tests that list every field of a student or setting gain the new ones. The test for the first Tab stop in the result now meets a card.
- No new dependency.
