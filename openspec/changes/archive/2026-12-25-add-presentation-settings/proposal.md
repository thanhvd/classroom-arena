# Proposal

## Why

The app is shown on projectors and old TVs, in loud and in quiet classrooms, to students in the last row and to some who do not bear flashing or movement. So far a teacher can only change the theme. Nine more games follow, and each should get sound, voice, shaking and calmer effects without solving them again.

## What Changes

- Games and the answer clock have sounds, made by the browser without audio files. A button in the toolbar and a switch in the settings turn them off.
- A Vietnamese voice can open a turn and read out the names in the result. It is off by default and uses only voices that work on the device itself. Without one, the settings say so, and the turn runs without it.
- The picture lights up and shakes at strong moments. The strength of the shaking is a setting; flashes and all movement can be turned off.
- Text can be shown at 125 or 150%, on small screens at 125%.
- A margin keeps everything visible on TVs that crop the edges.

### Differences from the original

| Difference | Basis |
|---|---|
| Text is really 1.25 and 1.5 times as large; the original used 1.2 and 1.38 | DEC-010, DEF-008 |
| Names that already fill the wheel, and most of the live name, do not grow with the text size; the wheel keeps its size instead | REQ-093: a larger text must not make the picture and its labels smaller |
| Text size and margin also apply to lobby and settings | REQ-092, REQ-093 |
| The margin follows width and height, because a TV crops a share of each. The original uses one width on all sides | REQ-092 |
| Online voices are never used | REQ-104, GAP-14 |
| The switch for the voice is in the settings only; the original also has a button in the toolbar | At 320 px there is no room for a sixth button |
| The system setting for less motion has the same effect as the one in the app | DEC-011, REQ-095 |

### Not in this change

New games. A volume control: the computer has one. Voices for questions and answers. Choice among several voices.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `presentation-settings`: sound, voice, text size, margin, shaking, reduced flashing and reduced motion (REQ-088 to REQ-090, REQ-092 to REQ-095).
- `game-stage`: the sound button on the stage; reduced motion can also be chosen in the app.
- `game-scenes`: what is heard and seen when the wheel passes a sector and stops.
- `app-shell`: the sound button in the toolbar of the lobby.
- `oral-assessment`: sounds of the answer clock (REQ-084).

## Impact

- Stored settings gain `sound`, `voice`, `textSize`, `overscan`, `shake`, `reduceFlash` and `reduceMotion`. The format version stays 1: older data is read and gets the defaults.
- New: `src/sound.ts`, `src/voice.ts`, `src/effects.ts`. Changed: `src/games.ts` (scene contract), `src/games/wheel.ts`, `src/paint.ts`, `src/Stage.tsx`, `src/turn.ts`, `src/state.ts`, `src/Drawer.tsx`, `src/Lobby.tsx`, `src/QuestionPanel.tsx`, `src/icons.tsx`, `src/main.tsx`, `src/styles.css`.
- No new dependency.
