# Tasks

## 1. Setup

- [ ] 1.1 Add `.gitignore` with `reverse-engineering-docs/`, `node_modules/`, `dist/`, test output and `.DS_Store`; verify by reading the file against design D9
- [ ] 1.2 Create `package.json`, strict TypeScript settings, Vite setup and `index.html` (Vietnamese language, zoom allowed) with only the dependencies in design D1; verify `npm run build` and `npm run typecheck` succeed
- [ ] 1.3 Set up Vitest and Playwright (Chromium, against the built app); verify `npm test` and `npm run e2e` each run one trivial passing test
- [ ] 1.4 Write `README.md` with the commands to install, run, test and build; verify each command works as written

## 2. State and storage

- [ ] 2.1 Implement state type, defaults and field checks (D2, D3); verify unit tests for empty storage, one value not allowed, missing field, invalid JSON, non-object JSON and unknown version
- [ ] 2.2 Implement reading with the unreadable-data copy, including an existing copy, a copy that cannot be stored, and storage that is denied; verify unit tests for each case, with the earlier copy unchanged
- [ ] 2.3 Implement the state signal and the saving effect, with failed saves reported through a callback; verify unit tests that nothing is written before the first change, that a change is written once, and that a full storage calls the callback and keeps the new state

## 3. Theme

- [ ] 3.1 Define color variables for both themes and set `data-theme` before the first render (D5); verify a unit test that every text and background pair reaches 4.5:1
- [ ] 3.2 Add the theme control to the lobby toolbar; verify browser tests for first run light with a dark system preference, switching, and dark after a reload

## 4. Lobby and messages

- [ ] 4.1 Build the lobby with product name constant, toolbar, privacy bar and a short text for the empty game list; verify a browser test that the lobby, the three controls and the privacy note are visible
- [ ] 4.2 Build the message area (one message, replaced by the next, polite announcement, disappears by itself) and connect the storage messages from group 2; verify browser tests for replacement with full display time, damaged data, denied storage and full storage

## 5. Settings drawer

- [ ] 5.1 Build the drawer with `inert` page content, focus on the close button, and closing by button, backdrop and Esc with focus return (D4); verify browser tests for all three ways, for Tab never leaving to the page behind, and for a closed drawer after a reload
- [ ] 5.2 Add the light/dark choice to the drawer with its selected state exposed; verify a browser test that toolbar and drawer agree in both directions, and that a message shows above the open drawer

## 6. Fullscreen and keys

- [ ] 6.1 Add fullscreen controls to toolbar and drawer that follow the browser's state, hide when unsupported and report a refusal; verify browser tests for entering, leaving by other means, refusal and missing support
- [ ] 6.2 Add the F key, ignored in text fields and with Ctrl, Alt or Command; verify browser tests for two presses, for typing in a text field added by the test, and for Ctrl+F

## 7. Integration checks

- [ ] 7.1 Add the content security policy to the built page (D7); verify a browser test that records all requests during open, change and reload, and finds only the app's own address and no console policy errors
- [ ] 7.2 Verify in browser tests at 320 px width that every control of lobby and drawer lies inside the viewport without sideways scrolling, and that each control has a non-empty accessible name
- [ ] 7.3 Run typecheck, unit tests, browser tests and `openspec validate add-app-foundation --strict`; verify all pass, and list each spec scenario with the test that covers it in the change report
