# Progress

The project owner asked on 25 December 2026 for all remaining work to run without stops: separate agents handle one change at a time, and the orchestrator decides findings and blockers by its own recommendation. Gates 3 to 5 are therefore decided by the orchestrator and logged here for later review.

## Changes

| # | Change | Status | Tests | Notes |
|---|---|---|---|---|
| 1 | add-app-foundation | **done** | 48 unit, 51 browser | Not checked: real screen reader, Firefox, Safari |
| 2 | add-class-roster | **done** | 147 unit, 119 browser | Not checked: files saved by real Excel or school systems, real screen reader, Firefox, Safari |
| 3 | add-student-selection | **done** | 190 unit, 147 browser | Logic for the draw is ready, no screen uses it yet. Not checked: real screen reader, Firefox, Safari, touch screen |
| 4 | add-game-stage-and-wheel | **done** | 241 unit, 220 browser | **First version usable in class.** Not checked: a real projector, a slow school computer, a certified flash test, real screen reader, Firefox, Safari |
| 5 | add-question-bank | **done** | 456 unit, 271 browser | 247 of 283 trial school formulas work; the rest show their source or a red command. Not checked: Windows math fonts, files from real Excel, real screen reader, Firefox |
| 6 | add-perk-cards | **done** | 466 unit, 299 browser | Not checked: real screen reader, Firefox, Safari, a real touch screen or projector |
| 7 | add-oral-assessment | **done** | 514 unit, 366 browser | All tests also pass on Linux. Not checked: real Excel, real screen reader, Firefox, Safari, a really hidden tab |
| 8 | add-presentation-settings | **done** | 528 unit, 476 browser | Not checked: a real Vietnamese voice, sound in a classroom, whether a voice that Android calls local stays on the device, a real TV, a certified flash test, Firefox, Safari |
| 9 | add-game-marble-race (01) | **done** | 573 unit, 497 browser | At 8 seconds a turn usually takes 9 to 11. With 60 students the numbers are faint for the first seconds. Not checked: a real projector, a slow school computer, sound by ear, Firefox, Safari |
| 10 | add-game-duck-race (10) | **done** | 627 unit, 524 browser | At 8 seconds a turn takes 9 with two picked students and 10 with three. From 35 students on, ducks cover each other at times. Not checked: a real projector or phone, sound by ear, Firefox, Safari |
| 11 | add-game-shrinking-zone (02) | **done** | 687 unit, 550 browser | Names on the map only up to 12 students. With 35 and more, figures cover each other for moments. Not checked: a real projector or phone, sound by ear, Firefox, Safari |
| 12 | add-game-crew-vote (05) | **done** | 748 unit, 578 browser | At 8 seconds single votes are too fast to follow, bars and leader are not. Not checked: a native speaker's opinion on the ten lines, a real projector or phone, sound by ear, Firefox, Safari |
| 13 | add-game-claw-machine (08) | **done** | 808 unit, 607 browser | With 4 students, 3 drawn, 20 s on a 4:3 screen the flash share reaches 0.222 (limit 0.25). Not checked: a real projector or phone, sound by ear, Firefox, Safari |
| 14 | add-game-pass-the-bomb (07) | **done** | 897 unit, 635 browser | With an alarm clock instead of a bomb. At a corner of the table a neighbor can be nearer to the clock; a line shows the holder. Not checked: a real projector or phone, how the ring sounds, Firefox, Safari |
| 15 | add-game-red-light (04) | **done** | 1021 unit, 665 browser | A game of statues. In classes of 13 or more the numbers are faint for 1 to 3 s while the class runs. Highest flash share measured 0.173 (60 students). Not checked: a real projector or phone, how the giggle sounds, Firefox, Safari |
| 16 | add-game-card-pack (03) | **done** | 1112 unit, 694 browser | At 8 seconds with three cards a round of clues lasts 1.28 s. On a phone the titles of the clues are 9 to 10 px with three cards. An entry without a family name such as "Văn An" shows "VĂN" as family name. Not checked: a native speaker's opinion on the texts, a real projector or phone, sound by ear, Firefox, Safari |
| 17 | add-game-radar (06) | **done** | 1220 unit, 735 browser | A friendly satellite; also the lobby with ten cards. At 15 s with one cloud a single try can last 4.1 s. At 8 s with two or three drawn there is always exactly one cloud. Not checked: a native speaker's opinion on the texts, a real projector or phone, sound by ear, Firefox, Safari |
| 18 | close-parity-gaps | **done** | 1270 unit, 756 browser | Reviewed by the orchestrator, without a separate agent, because it is small. At 568 x 320 with 150% text the message covers most of the reset for about 8 seconds; clicks go through it. Not checked: a real screen reader, presenter remote or touch screen, Firefox, Safari |
| 19 | even-early-signs | **done** | 1276 unit, 756 browser | Reviewed by the orchestrator. With 60 students at 8 s one starting place still wins 1.8 times its fair share (before 10.8), and about a second after the gate opens the winner is nearly always in the front half. Not checked: a real slow computer or projector, how the jump of the marbles feels to a class |
| - | Parity audit (Stage E) | **done** | 85 match, 20 better by decision, 6 dropped by decision | Report: `docs/parity-report.md`. The filled checklist stays with the evidence, outside the repository |

## Decisions made by the orchestrator

| Date | Decision | Reason |
|---|---|---|
| 2026-12-25 | Gate 3 for change 1 approved with its four defaults | Owner's instruction above |
| 2026-12-25 | Git: the orchestrator commits and pushes to `main` after each reviewed change. No deployment | Requested by the owner, who accepts that the repository is public |
| 2026-12-25 | `reverse-engineering-docs/` stays out of git | Q-08: it holds screenshots of another author's product, and publishing cannot be undone |
| 2026-12-25 | Review 1: items 1, 2, 3, 7, 8, 11 and three tests of item 10 are fixed. Item 9 (message covers the toolbar for 8 s at 400% zoom on a very low viewport) and item 12 (original's name in a planning document) are left | Small effect; the repository itself carries that name |
| 2026-12-25 | Review 2: items 1 to 7, 9 and 11 and the wrong message in 10 are fixed. Left: item 8 (text typed while a file is being read) and small points of 10 | Item 8 was seen only with reading slowed down artificially |
| 2026-12-25 | Each open window keeps its own active class (design D9 of add-class-roster) | A second window must not disturb a running turn (Q-06) |
| 2026-12-25 | Review 3: S1, S2, M3, M4 and M5 are fixed; a choice made during a turn counts for the next turn. M1 is left | M1 needs a browser that never sends its storage event |
| 2026-12-25 | Review 4: M1 to M3, S1 to S3 and the first two contract changes are fixed. M3: the wheel shows the earlier picks inside its own picture. Left: tiny long names at 320 px, much scrolling at 568 x 320 with 200% text | The result dialog shows every name in full |
| 2026-12-25 | Questions can be imported from a file (OPT-005, import only) | The brief for change 5 mentioned files; teachers keep questions in tables, and the reader for name files is reused |
| 2026-12-25 | Review 5: M1, M2, S1 to S5 and two minor points are fixed; the other minor points are left | Small effect, listed in the review |
| 2026-12-25 | Review 6: S1, S2 and minor points 2 to 5 are fixed. Left: no test for a blinking card animation, and scrolling at 320 px | The reviewer measured no unsafe flashing; the button is reached by scrolling |
| 2026-12-25 | Grading also stores the chosen perk, as REQ-076 says | Points stay when the dialog is closed (DEC-004), so the card that belongs to them must stay too |
| 2026-12-25 | A push to `main` now also publishes: the owner added CI and automatic deployment (`deploy/README.md`). This replaces "No deployment" above | Only reviewed changes with all checks passed are pushed, and the CI result is checked after each push |
| 2026-12-25 | A math font (STIX Two Math, 400 KB) is part of the app and loads only on devices without one | On Linux, and probably on many phones, braces and roots did not grow |
| 2026-12-25 | Before a push, all tests also run on Linux in Docker | The first two CI runs failed on wider fonts, a missing math font and tests that depended on time |
| 2026-12-25 | With a wide system font the result may be higher than the screen; its controls then stay in view | Names keep their 48 px. The CI computer has such a font (DejaVu Sans), Windows and macOS do not |
| 2026-12-25 | Review 7: all findings about points, cards and copies are fixed before the commit, except three small ones | What the app says about stored points must be true |
| 2026-12-25 | The MC voice uses only Vietnamese voices that the browser calls local | Other voices send the names of students to a server |
| 2026-12-25 | Flashing is measured in a box of a third of the screen's width and height | WCAG derives its 341 x 256 px from a 1024 x 768 page. With a fixed box the result would depend on the pixels of a projector, not on what students see. It is not a certified test |
| 2026-12-25 | Review 8: S1 to S5 and minor points 1, 3, 4 and 5 are fixed, also grade buttons that are cut off at 150%. Left: 2, 6, 7 and 8 | They need Safari, 300% text or a browser without working audio, or are cosmetic |
| 2026-12-25 | Review 9: S1 to S4 and minor points 1, 3, 4 and 7 are fixed. A finish lights up unless the picture did so less than a second before; the requirement says this now. Left: 2, 5 and 6 | Finishes often come less than a second apart, and the flash limit goes first. The points left are cosmetic |
| 2026-12-25 | Review 10: M1, S1 to S3 and minor points 1, 4, 5, 6 and 7 are fixed. Left: 2 and 3 | Details on phones held upright; the list and the story text show the same name |
| 2026-12-25 | The double tap test in `e2e/app-shell.spec.ts` gives its touches fixed times | It failed at random on a busy Linux computer; with the guard removed it still fails, as it must |
| 2026-12-25 | Review 11: S1 to S4 and minor points 1, 2 and 6 are fixed. The chances of the last four are true and never 0. How a student moves may show about two seconds early who the last four are, but not which of them is drawn; the requirement says so. Left: 3, 4 and 5 | A drawn student can never be guessed with more than the shown chance |
| 2026-12-25 | In the crew vote robots elect who goes on a spacewalk. No suspects, nobody is thrown out, no votes from classmates | The original's accusation would shame a student in front of the class |
| 2026-12-25 | Review 12: M1 (the length of the bars showed the winner), S1 to S3 and minor points 1 to 4, 7 and 8 are fixed. Left: 5 and 6 | Small names before the start appear large on the cards; three of three students is a rare case |
| 2026-12-25 | Review 13: S1 to S3 and minor points 1 to 5 and 8 are fixed. The seed of a browser test now also fixes the draw, for all games. Left: 6 and 7 | Before, a flash test measured another turn each time, so it could pass or fail by luck |
| 2026-12-25 | Pass the bomb becomes pass the alarm clock: it goes round the ring and rings at the end | A bomb that goes off beside a named child does not fit a class. The rules stay: fewer and fewer seconds, five stay in play, the others are safe |
| 2026-12-25 | Review 14: S1 to S4 and minor points 2 and 4 are fixed. The lobby may scroll with the margin on; the margin test looks at both ends of the page. Left: 1 and 3 | The requirement asks for a distance to the edges, not for a lobby without scrolling |
| 2026-12-26 | Statues: in classes of 13 or more the numbers are at 15% while the class runs across the line (1 to 3 s) | At 40% or more, 60 students are above the flash limit, also in a 20 s turn. Color and disc can be followed, and the number is back at the stop |
| 2026-12-26 | Review 15: S1, S2 and minor point 1 are fixed. Left: 2 (runners overlap for a moment) and 3 ("Hì hì!" is small) | Point 1: a circle, a triangle and an octagon one after the other could recall the TV series, so "SẴN SÀNG" has no shape. Ring, sign and wobble say the same as "Hì hì!" |
| 2026-12-26 | CI runs the browser tests on three machines at the same time. The time limit of 15 minutes stays | With 665 tests one machine reached the limit, and the game of statues was not deployed. All three must pass before a deployment |
| 2026-12-26 | Card pack: a clue may show what it says, and nothing more. Results that agree in all clues shown so far give equal pictures, sounds and texts | In this game the way to the name is the reveal itself. Counts hold for all clues so far, so they never rise (DEF-010) |
| 2026-12-26 | The levels belong to the pack only, with own names and stars. Nothing about worth, luck or buying | No student is "common" or "rare" |
| 2026-12-26 | In the lobby the statues come before the crew vote | The original has them as 04 and 05; they were listed the wrong way round |
| 2026-12-26 | Review 16: S1 to S3 and minor points 1 to 3 are fixed. Left: 4 (a note in brackets after a name counts as part of the name) | Rare, and the count stays true for the letter shown |
| 2026-12-26 | Radar becomes a friendly satellite that tunes in to say hello. A cloud takes the place of the firewall, the pulse panel shows the received wave, and the percentage is how clear the signal is | No student is hunted, and no number is invented (a heart rate) or can be read as a chance |
| 2026-12-26 | The cloud can hide the same student again, unlike in the original | Otherwise a class would know that somebody who was hidden is not called next |
| 2026-12-26 | The lobby is up to 100rem wide (all ten cards at 1920 x 1080); below that a hint says that more games follow | A teacher must notice that there are more games than the screen shows |
| 2026-12-26 | Review 17: S1, S2 and minor points 1 and 2 are fixed. The hint is shown on every screen by code; the requirement was not narrowed. Left: 3 (the hint can stay up to 50 px too long) | It is seen only in windows of 766 to 811 px height |
| 2026-12-26 | Audit part 1 (97 requirements, without the content of the games): 77 match, 13 are better by decision, 6 dropped by decision, 1 partial, none wrong. Change 18 closes the partial one and three observations (way to the reset, Space key on the start button, scroll position of the drawer) | The reset is needed at the end of every round, and was four screens down |
| 2026-12-26 | The last story text comes at least a second before the end at every length, instead of in proportion (REQ-096) | The name needs a fixed time to be read. The spec is corrected openly in change 18, no game changes |
| 2026-12-26 | No confetti with the result | Being called is not a win, and it would need its own limits for flashing |
| 2026-12-26 | Audit part 2 (14 requirements, the content of the ten games): 8 match, 6 are better by decision, none partial or wrong. Change 19 fixes its four findings: starting places in the marble race, the moment of the slow text of the wheel, a label cut off in the zone, the tag of the wheel | The draw is fair in all games, but in two of the first ones a class could learn early signs. The rule about early signs was made after them |
| 2026-12-26 | Change 19: four older test expectations changed with the behavior (marbles that jump can overlap, one more random number per course, the slow text of the wheel has no fixed moment) | The old numbers described exactly what was to be fixed; other faults of the same kind still fail the tests |
| 2026-12-25 | Red light, green light is told as a game of statues: a friendly thing from outside (a butterfly, a breeze) makes one statue wobble, and that student is invited. A lamp instead of a laser, nothing that recalls the TV series | Nobody is caught or blamed for a mistake; DEC-002 asks for own artwork |

## Carried over to later changes

| To | Requirement | From |
|---|---|---|
| add-class-roster | Two open tabs must not silently overwrite each other's data, including data in a newer format | Review 1, item 4 |
| add-class-roster | A `classes` value of the wrong type counts as unreadable data, not as a missing value | Review 1, item 5 |
| add-class-roster | The settings drawer shows that a copy of unreadable data exists, because the message disappears | Review 1, item 6 |
| add-class-roster | Sample class on first run; remembered drawer tab | Approved map, adjusted in change 1 |
| add-game-stage-and-wheel | Student color follows the roster position (design D2 of add-class-roster) | GAP-04 |
| add-student-selection, add-game-stage-and-wheel | Name form per place: full name in the called list and result, short form available to games (design D3 of add-class-roster) | GAP-01 |
| add-game-stage-and-wheel | Draw with `drawStudents` before the scene. If nobody is left, start no game, show the reason and open the drawer on the class tab | Build report 3 |
| add-game-stage-and-wheel | End the designation when the result appears, not when a turn is canceled (Q-01) | Build report 3 |
| add-game-stage-and-wheel | Mark students as called on confirm and on "spin again". Keep the result open until the mark is stored, because newer data from another window can refuse it. `markCalled` does not report a refusal, so find a way to see it (review 3, M2) | Build report 3 |
| add-game-stage-and-wheel | Fix the class, settings and winners at the start of a turn (Q-06). Never show a designation on the stage | Build report 3 |
| add-game-stage-and-wheel | Space must not start a turn while a turn-size option has the focus (Q-05) | Build report 3 |
| All game changes | Follow design D1 and D2 of add-game-stage-and-wheel: one file in `src/games/`, an icon, one line in `GAMES` in the order of the original, and a test that finds the winners in the final picture | Build report 4 |
| All game changes | Sound, voice, silence, reduced motion and margin need no code. Extra effects are `cues` (sound, shake, flash), and labels use `view.textScale` | Build report 8 |
| All game changes | No more than three flashes a second over a large area, measured and tested; draw text with `view.fillText` | Review 4 |
| add-game-marble-race | Simulate inside `prepare`, skip that when there are no winners, and measure how long it takes | Build report 4 |
| add-perk-cards, add-oral-assessment | A message is hidden behind an open result, so show feedback inside the result dialog | Build report 4 |
| add-presentation-settings | Sound and voice can follow the story texts (`beats`) | Build report 4 |
| add-presentation-settings | Sound of the clock: a beep in each of the last seconds and a final tone (REQ-084). Place: `step` inside `Clock` in `src/QuestionPanel.tsx`; stop the tone in the same cleanup | Review 7 |
| add-game-card-pack | The scene contract lacks the class size and the family name, which this game needs | Review 4 |
| add-presentation-settings | Options for shake, flash and text size must reach the scenes | Review 4 |
| add-oral-assessment | Show questions with `<QuestionText>`, left-aligned; the bank can be empty and an answer can be missing. Fix the question at the draw, because another window can delete it. Check wide formulas on a large screen | Build report 5 |
| add-oral-assessment | The result dialog has little free height at 1280 x 720 with cards, so the question needs its own layout or must replace the cards. Decide whether grading also stores the perk (REQ-076) | Build report 6 |
| add-oral-assessment | The teacher can download and delete the copies of unreadable data, because they can hold names of minors | Build report 2 |
| add-game-marble-race | No game engine. Own small simulation (circles, walls, pegs, fixed time step) on Canvas 2D: run it to the end before the scene starts, then give the chosen students the marbles that finish first (MAP-01). Use a physics library only if marbles visibly get stuck or pass through walls | Orchestrator, 2026-12-25 |
| All game changes | The first picture must also be equal before and after the start on tall screens (390 x 844, 1080 x 1920). Measure flashing with 3, 4, 12 and 60 students in both themes, on 16:9 and also on 4:3 screens (1400 x 1050), because many school projectors are 4:3. White text that grows or moves is the usual cause. Measure on Linux too, with 150% text: its wide font makes the names larger. Use names long enough to fill their space. A mark on the winner before the reveal must make a test fail: ring, trail, map dot, speech bubble and sound | Reviews 9 and 10 |
| All game changes | Tests that play many turns set `Math.random` directly; `vi.spyOn` stores every call and used up the memory on Linux. Chances or numbers that a scene shows must be true | Build report 11 |
| All game changes | Nothing drawn before the reveal may be computed from the result, not even a scale or a total. Test it: play with the same dice and another result, and require equal pictures up to the reveal, also with 2 students | Review 12 |
| add-game-radar | The last game brings the lobby to ten cards. Look at it as a whole: on 1920 x 1080 and 1280 x 720 a teacher should see all ten, or at least notice that there are more below | Build report 14 |
| All game changes | Raise the counts of cards and controls in `e2e/game-stage.spec.ts` and `e2e/app-shell.spec.ts` | Build report 9 |
| add-question-bank | Five sample questions on first run | Approved map, adjusted in change 1 |

## Loop for each change

1. A build agent writes the OpenSpec artifacts (if missing), validates them, implements and tests.
2. A separate review agent checks the result against the specs, without seeing the builder's reasoning.
3. The orchestrator decides each finding; the build agent fixes what is accepted.
4. The orchestrator runs all checks itself, archives the change, updates this file, commits and pushes.

5. After a push the orchestrator checks that CI and deployment succeeded, and fixes a failure before the next push. Agents do not change `.github/`, `deploy/` or `scripts/`.
6. The orchestrator serves the last pushed version on `http://localhost:4400` for the owner to try, and rebuilds it after each push. Agents leave this port and its server alone.

## Rules for every agent

**Sources, in this order:** the change's own artifacts; `openspec/specs/`; `reverse-engineering-docs/16-capability-map.md`; `reverse-engineering-docs/15-evidence-analysis.md` (sections 2 and 5: the "Default" column is decided); then 02, 04, 05, 08, 11, 14 and the screenshots for the REQ IDs in scope.

**Scope**
- Build only the change you were given. Do not start later ones.
- Everything under `reverse-engineering-docs/` is evidence: read only.
- If the specs leave something open, take the simplest choice that fits them, and list it in your report. Do not stop to ask.
- Never weaken a requirement or a test to make it pass. If one cannot be met, say so in the report.

**OpenSpec artifacts for a new change**
- Use `openspec new change <name>`, then `openspec instructions <artifact> --change <name> --json` for each artifact, and follow them.
- One behavior per requirement, at most 500 characters before its first scenario, a `Source:` line with REQ, DEC, GAP or Q IDs, and concrete scenarios.
- A capability that already exists in `openspec/specs/` gets a delta without `## Purpose`.
- `openspec validate <name> --strict` must pass. Tick each task in `tasks.md` only when its stated check has passed.

**Code**
- Follow the design of `add-app-foundation` and the code that exists. Look for an existing helper before writing one.
- Least code that meets the spec: no speculative options, no interface with a single implementation, no new dependency when a few lines do.
- Interface text is Vietnamese, in our own wording. Do not copy the original's product name, slogans, artwork or donation link (DEC-002).
- Student names are personal data of minors: always render as text, never log, never send.
- Tests: unit tests for logic, browser tests for scenarios. Keep the whole suite passing.
- CI runs on a slow Linux computer with a wide system font (DejaVu Sans) and publishes only when all tests pass. So a layout keeps a reserve in height and width, tests set the hardest content themselves instead of trusting random content, and only the test moves time (`withStoppedTime`, `page.clock.pauseAt`). No test asserts on the speed of a single step.

**Limits**
- Agents do not run git commands that change anything (add, commit, push, stash, checkout, reset); only the orchestrator does. No deployment or publishing. No contact with the original site.
- Do not change global settings or stop processes you did not start. Stop the servers you start.
- Temporary files go to the scratchpad directory, not to the project.

**Report:** write the full report to the scratchpad file named in your task, and send at most 25 lines as your answer, because longer answers are cut off. What works now; commands run with real pass and fail counts; choices you made; anything not done or not verified.
