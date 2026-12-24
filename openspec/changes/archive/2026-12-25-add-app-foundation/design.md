# Design

## Context

The repository holds only documents; there is no code to fit into. The app is used on classroom computers, projectors and touch TVs, often on slow machines. It handles names of minors, so it must work without contacting anyone. See proposal.md for motivation and specs/ for behavior.

The remaining sixteen changes build on this one. It should therefore settle the few things that are expensive to change later (language, component library, state, theme colors) and nothing else.

## Goals / Non-Goals

**Goals:**

- One place where state lives and is saved, usable by all later capabilities.
- Drawer and message area that later capabilities fill with content.
- Tests that run against the built app, in a real browser.

**Non-Goals:**

- Types or sample data for classes and questions. Their own changes add them.
- The game scene contract, routing between screens, icons library, tab bar in the drawer.
- An abstract storage interface. There is one storage; a second one (cloud) is deferred.
- Hosting. The build is a folder of static files that any host can serve.

## Decisions

### D1. TypeScript, Vite and Preact

Preact is small (a few kilobytes), renders text safely by default, which later matters for student names, and its component model is widely known. JSX is compiled through the TypeScript settings, so no extra Vite plugin is needed.

- *No library:* no dependency, but drawer, dialog and lists share much state and would need hand-written updates.
- *React:* same model, larger download, no benefit here.
- *Svelte:* equally suitable; its own file format and compiler are one more thing to learn.

Runtime dependencies: `preact`, `@preact/signals`. Development only: `vite`, `typescript`, `vitest`, `@playwright/test`.

### D2. One state signal, saved by one effect

The whole stored state is one value in a signal. Components read it; small functions replace it. One effect writes it to storage after each change, so no feature can forget to save.

```ts
interface AppState { version: 1; settings: { theme: 'light' | 'dark' } }
```

- *A save call in every action:* easy to forget.
- *A state library:* more than needed for one object.

### D3. One LocalStorage key, checked when read

Key `classroom-picker:v1`, neutral so that a later product name does not affect it. Reading has three outcomes:

| Stored value | Result |
|---|---|
| Nothing | Defaults; nothing written |
| JSON object with a known version | Each field checked; default used where a field is missing or not allowed |
| Anything else | Moved to `classroom-picker:unreadable:<time>`, then defaults and a message |

If the copy cannot be stored, the original stays where it is and saving is turned off for the visit, with a message. Losing a teacher's data is worse than losing one visit's settings.

Checks are plain functions. A validation library is not needed for this shape.

- *IndexedDB:* the data is about 8 KB per class (EVID-101), and IndexedDB would make every read asynchronous.

### D4. Own drawer element with `inert`, not `<dialog>`

The page content gets the `inert` attribute while the drawer is open. That blocks pointer, focus and screen readers in one step. Esc, backdrop click and focus return are a few lines.

- *Native `<dialog>` with `showModal()`:* offers the same for free, but makes everything outside it inert, including the message area. Messages produced in the drawer, which is where most come from, would then not be announced.

Structure: `main` (inert while open), drawer, message area, as siblings.

### D5. Colors as CSS variables, theme as an attribute

`data-theme` on the root element switches one set of CSS variables. It is set before the first render, so a dark room does not get a white flash from the app. Text and background pairs keep a contrast of at least 4.5:1 in both themes. The original's muted light-theme text does not reach that, so its values are not copied.

### D6. System fonts and inline icons

System fonts cover Vietnamese on current systems, need no download and no third party. Four icons are needed now; they are inline SVG. An icon package can be added when the ten game cards need one.

### D7. Browser-enforced privacy

The built page carries a content security policy that allows only its own address and blocks all data connections (`connect-src 'none'`). The promise "nothing leaves the device" then does not depend on every later change remembering it. It is added at build time only, because the development server needs a connection for live updates. Inline style attributes stay allowed, since formula rendering will need them later.

Limit: the policy does not cover WebRTC. Browsers still allow `RTCPeerConnection` under it, and the `webrtc 'block'` directive had no effect in the Chromium tested. The app does not use WebRTC, and a later change must not add it without deciding this point again.

### D8. Tests

- Vitest for reading and checking stored data.
- Playwright in Chromium for all scenarios, against the built files, so that D7 is tested too.

### D9. Repository hygiene

`.gitignore` excludes `reverse-engineering-docs/` (Q-08), build output, dependencies and `.DS_Store`. This change does not create a git repository, commit or push.

## Risks / Trade-offs

- [Two tabs of the app overwrite each other's data, last save wins] → Harmless while only a theme is stored. Must be settled in `add-class-roster`, when real data arrives.
- [Teacher clears browser data and loses everything] → Inherent to device-only storage; the privacy bar says where data is kept. A backup file is OPT-005, a later change.
- [Fullscreen differs between browsers] → Controls follow the browser's own event and hide when unsupported; only Chromium is tested automatically.
- [Policy in D7 blocks a later feature] → It fails visibly in the browser tests, and widening it is a deliberate, reviewable line.
- [System fonts look slightly different per device] → Accepted. A bundled font can be added without touching behavior.

## Open Questions

- Final product name. The working title is `Lên Bảng`, kept in one constant. "Classroom Arena" belongs to the original (DEC-002), so it is not used in the interface.
