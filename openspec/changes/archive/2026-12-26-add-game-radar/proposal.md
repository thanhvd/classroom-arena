# Proposal

## Why

Nine of the ten games are ready. The last one is the only game in which a technical device looks for a signal, and the only one in which an attempt can fail shortly before its end. With ten cards the lobby also becomes higher than most screens, and at 1366 x 768 it ends exactly between two rows, so nothing tells a teacher that there are more games.

## What Changes

- A tenth game, "Vệ tinh gửi lời chào" (the satellite sends its greetings): every student is a signal pillar on a radar disc. A beam goes round twice. After the first round at most ten signals are left, after the second four.
- A small satellite then tunes in to one of the four. A ring and a number show how clear the signal is. Shortly before 100% a cloud drifts in between, the signal is lost, and the satellite tries again with any of the four. This happens one to four times.
- When no cloud comes, the signal reaches 100%. The satellite greets this student, who is called. With two or three drawn students it goes on to the next one.
- In the corners a log of what has happened, line by line, and a panel with the wave as the satellite receives it: rough at first, calm when the signal is clear.
- The lobby shows ten cards, in the order of the original. It uses more of a wide screen, so that all ten can be seen at 1920 x 1080. Wherever some are below the edge, a hint says so.

### Differences from the original

| Difference | Basis |
|---|---|
| A satellite that wants to say hello, not one that hunts. No targets, no crosshair, no locking, nothing turns red | Decision for this change. No student is hunted in front of the class |
| The percentage says how clear the signal is ("Rõ 67%"), in words, as a ring, and in the shape of the wave. In the original it is the progress of a lock | The number must be true, and must not look like a chance to be called |
| A cloud instead of a firewall. It drifts between satellite and signal | Something from outside, so it is nobody's fault, and a primary school class understands it |
| The cloud comes at 80 to 98%, one to four times in a turn. In the original once, at 99% | With one cloud in every turn the class would know after the first cloud that the next student is called |
| After a cloud the satellite can come back to the student it has just lost, with the same chance as to the others. In the original it is another one | Otherwise whoever was hidden by a cloud would never be called next, and a class would learn it |
| The panel shows the wave that the satellite receives. The original shows a heart rate | A heart rate of a student would be invented |
| Counts in log and story are the pillars in the picture: at most ten after the first round, four after the second. The log of the original said TOP 10 with seven names visible | The numbers must be true |
| The log speaks Vietnamese and in short everyday words. The original shows English commands like a hacker's screen | The class must understand it. It repeats only what picture and story say |
| All signals have the number and the color of the student from the start. In the original they are nameless until they are filtered | Everybody can find the own signal. Numbers are unique |
| The students stand in rows on the disc, in the order of the list. In the original they stand anywhere | With 60 students no number covers another one |
| When four are left the picture comes closer, and they get equal places beside each other | Their names must be readable from the back |
| Two or three students can be called in one turn, and large signs show them at the end | REQ-063 knows only one drawn student |
| The turn takes exactly the time of the setting. In the original it takes 0.4 seconds more | The signs are part of the turn |
| Own title, texts and artwork | DEC-002 |

### Not in this change

Other changes to the lobby, such as shorter descriptions, a search or groups of games.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `game-scenes`: what the class sees in the satellite game (REQ-063).
- `game-stage`: the lobby lists ten games and shows that there are more below the edge.

## Impact

- New: `src/games/satellite.ts` with its test, `e2e/satellite.spec.ts`.
- Changed: `src/games.ts` (one line in the list), `src/icons.tsx`, `src/Lobby.tsx` and `src/styles.css` (width and hint), `README.md`, and the tests that count the cards or name the number of a game.
- The scene contract, sounds and colors stay as they are. Stored data does not change. No new dependency.
