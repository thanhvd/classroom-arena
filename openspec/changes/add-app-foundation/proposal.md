# Proposal

## Why

The project has approved evidence and a capability map, but no app yet. Every later capability needs a page to live in, a place to show messages, and storage that keeps a teacher's data safe on the device. This change builds that base first, so rosters, picking and games can be added one at a time.

## What Changes

- A web app that opens on a lobby with a toolbar. No games yet: a game card appears only when its game exists (MAP-02).
- A settings drawer that opens over the page and closes by button, backdrop or Esc.
- Fullscreen by button or the F key.
- Short messages in the bottom-right corner.
- Automatic saving on the device, with defaults on first run.
- Recovery when saved data is damaged or cannot be written.
- A privacy bar, and a guarantee that the app contacts no other server.
- Light and dark themes.

### Differences from the original

| Difference | Basis |
|---|---|
| Own name, wording and look; no donation link | DEC-002 |
| No sign-in button | DEC-009 |
| Zoom works, and controls report their state to assistive technology | DEF-013, DEC-010 |
| No control is cut off on narrow screens | DEF-009, DEC-011 |
| F is ignored while typing | Q-05 |
| No request to a font server | GAP-14 |
| Damaged data is kept as a copy and the teacher is told | OPT-003, **needs approval in this change** |
| A failed save is reported | Not observed in the original (UNK-08), **needs approval in this change** |

### Adjustment to the approved map

REQ-102 also names a sample class and five sample questions. Nothing in this change can show them, so they arrive with their owners: the class in `add-class-roster`, the questions in `add-question-bank`. This change delivers the default settings and the rule that missing parts are filled with defaults. The remembered drawer tab (GAP-19) moves to `add-class-roster`, where a second tab first exists.

## Capabilities

### New Capabilities

- `app-shell`: lobby frame, settings drawer, fullscreen, messages, and rules that apply to every screen (REQ-097, REQ-100, REQ-111, GAP-19, GAP-20).
- `local-persistence`: saving on the device, defaults, recovery and the privacy promise (REQ-101 to REQ-104, GAP-14, GAP-18).
- `presentation-settings`: starts with the theme only (REQ-091); sound, voice and TV options come later.

### Modified Capabilities

None.

## Impact

- New source code, build setup and tests; the repository has none today.
- New dependencies, listed with reasons in design.md.
- Browser features used: LocalStorage and Fullscreen.
- No server, no account and no deployment in this change.
- `reverse-engineering-docs/` is excluded from version control, because the GitHub repository is public (Q-08).
