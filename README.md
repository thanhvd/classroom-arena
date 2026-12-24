# Lên Bảng

A web app that helps teachers in Vietnam pick students at random through short games. "Lên Bảng" is a working title, held in `src/product.ts`. Data stays in the browser on the teacher's device.

Needs Node.js 24 or later.

## Commands

| Command | What it does |
|---|---|
| `npm install` | Installs the dependencies |
| `npx playwright install chromium` | Installs the browser for the browser tests (once) |
| `npm run dev` | Starts the development server and prints its address |
| `npm run typecheck` | Checks the types |
| `npm test` | Runs the unit tests (Vitest) |
| `npm run e2e` | Builds the app and runs the browser tests against the build (Playwright) |
| `npm run build` | Writes the app to `dist/`, a folder of static files for any host |
| `npm run preview` | Serves the build locally |

## Where things are

| File | Purpose |
|---|---|
| `src/state.ts` | The stored state, its defaults and checks, and the functions that change it |
| `src/storage.ts` | Reading and saving on the device, the copy of unreadable data, and following other windows |
| `src/roster.ts` | Names: cleaning, short form, matching with the old list, reading pasted text and files |
| `src/selection.ts` | Who can be picked, the fair draw, and the teacher's choice for the next turn |
| `src/ClassTab.tsx` | Class settings: classes, name list, attendance, designation, called list |
| `src/Dialog.tsx` | Questions and short forms that need an answer |
| `src/sample.ts` | The 35 invented sample names |
| `src/messages.tsx` | `showMessage()` and the message area |
| `src/Drawer.tsx` | Settings drawer, its tabs, display settings and rules for a turn |
| `src/Lobby.tsx` | Lobby |
| `src/shortcuts.ts` | Single-key shortcuts that do not disturb typing |
| `src/styles.css` | Styles; all colors are variables at the top |
| `vite.config.ts` | Build, including the content security policy |
