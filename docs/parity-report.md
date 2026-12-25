# Parity report

State: 26 December 2026, after change 19. "Lên Bảng" was compared with the documented behavior of the app that it was modeled on: 111 requirements, 13 known defects.

## Result

| Result | Requirements | Meaning |
|---|---|---|
| MATCH | 85 | Does what the requirement says, with own texts and artwork (DEC-002) |
| BETTER | 20 | Different on purpose; each has a decision |
| DROPPED | 6 | Google sign-in and sync (REQ-105 to 109, DEC-009), donation link (REQ-110, DEC-002) |
| PARTIAL, MISMATCH, NOT VERIFIED | 0 | |

All 13 defects of the original are fixed or settled by a decision. None was copied.

How it was checked: two agents that had not built the app went through every requirement in a real browser (Chromium), with their own build. Passing tests of the project counted as a hint, not as proof. The statistics about early signs use hundreds to thousands of turns for each case.

## Main differences on purpose

- **Tone.** Nobody is hunted, caught, thrown out or blown up. The bomb is an alarm clock, red light is a game of statues, the radar is a satellite that says hello, and the crew elects somebody for a spacewalk.
- **Honest numbers.** Percentages, votes and counts are true. The counts in the card pack never rise (DEF-010).
- **Fairness.** The students are drawn before the game starts, and all who can be picked have the same chance, unless the teacher has designated somebody for this turn (DEC-001). The game only shows the result.
- **Safety of data.** A second grade replaces the first (DEC-003). Import, reset and delete ask when something would be lost (DEF-005). Unreadable data is kept as a copy.
- **Privacy.** In a complete recorded session the browser only requested the page, its script and its style. Voices that work online are never used.

## Found by the audit, and fixed

| Finding | Change |
|---|---|
| When everybody had been called, the reset was more than four screens down | 18 |
| The start button did not name the Space key; the settings kept their scroll position between tabs | 18 |
| The spec said that the last story text scales with the turn; it has a fixed time to be read (REQ-096) | 18, spec corrected by a decision |
| Marble race: with 60 students one starting place won 10.8 times its fair share, now at most 1.8 | 19 |
| Wheel: at 20 s with 12 students a fixed guess at the slow text was right in 85% of the turns, now in 9% | 19 |
| Zone: the label "An toàn" could be cut off at the lower edge; the tag of the wheel spoke of bad luck | 19 |

## Known limits

- **Marble race with 60 students:** about a second after the gate opens the winner is nearly always in the front half. So the back half of a very large class knows early that it is safe.
- **8 second turns with three students** are dense. 15 seconds is the better choice there.
- **Card pack:** an entry without a family name, such as "Văn An", shows "VĂN" as the family name.
- **Score file:** a name that starts with `=`, `+`, `-` or `@` gets an apostrophe against formulas, and keeps it when the file is imported again.

More limits stand in the table of `PROGRESS.md`.

## Not verified

These need a person or a device that was not available:

1. A real class with a projector or touch TV, and a slow school computer.
2. Sounds and a real Vietnamese voice, by ear.
3. A native speaker's opinion on the texts.
4. Firefox and Windows. Safari's engine ran only ten complete turns.
5. The score file in a real Excel.
6. A real screen reader.
7. A certified test for flashing. The project's own measurement stays below the limit of 0.25 of the watched area.
