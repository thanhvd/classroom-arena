# app-shell Specification

## Purpose

Gives every feature a common frame: the lobby, the settings drawer, fullscreen, short messages, and the rules that keep all screens reachable and understandable.

## Requirements

### Requirement: App opens on the lobby
The app SHALL show the lobby whenever it is opened or reloaded. The lobby SHALL show the product name and a toolbar with controls for theme, sound, fullscreen and settings.

Source: FEAT-001, UI-001, UI-002

#### Scenario: Open the app
- **WHEN** the teacher opens the app
- **THEN** the lobby shows the product name and the theme, sound, fullscreen and settings controls

#### Scenario: Reload with the drawer open
- **GIVEN** the settings drawer is open
- **WHEN** the page is reloaded
- **THEN** the lobby is shown and the drawer is closed

### Requirement: Settings drawer opens over the page
The app SHALL open the settings drawer over the current screen. While it is open, the page behind it MUST NOT react to pointer, keyboard or assistive technology.

Source: UI-011, GAP-19, EVID-116

#### Scenario: Open the drawer
- **WHEN** the teacher activates the settings control
- **THEN** the drawer opens and keyboard focus moves to its close button

#### Scenario: Page behind is blocked
- **GIVEN** the drawer is open
- **WHEN** the teacher moves through the page with the Tab key
- **THEN** focus never lands on a control behind the drawer

### Requirement: Settings drawer closes in three ways
The drawer SHALL close when the teacher uses its close button, clicks the backdrop, or presses Esc. Keyboard focus SHALL then return to the control that opened it.

Source: REQ-100, GAP-19, EVID-116

#### Scenario: Close with Esc
- **GIVEN** the drawer is open
- **WHEN** Esc is pressed
- **THEN** the drawer closes and focus returns to the settings control

#### Scenario: Close with the backdrop
- **GIVEN** the drawer is open
- **WHEN** the teacher clicks outside the drawer
- **THEN** the drawer closes

#### Scenario: Close with the button
- **GIVEN** the drawer is open
- **WHEN** the teacher activates the close button
- **THEN** the drawer closes

### Requirement: Toggle fullscreen
The app SHALL enter and leave fullscreen through the toolbar control, the drawer control and the F key. Both controls SHALL show the current state, also when fullscreen is left by other means.

Source: REQ-097, EVID-127

#### Scenario: Enter and leave with F
- **GIVEN** the app is in a window
- **WHEN** F is pressed twice
- **THEN** the app fills the screen after the first press and returns to the window after the second

#### Scenario: Controls follow the browser
- **GIVEN** the app is in fullscreen
- **WHEN** fullscreen is left with the browser's own command
- **THEN** both controls offer to enter fullscreen again

#### Scenario: Browser refuses
- **WHEN** the browser refuses a fullscreen request
- **THEN** the app stays usable and a message says that fullscreen is not available

#### Scenario: Browser has no fullscreen
- **WHEN** the app runs in a browser without fullscreen support
- **THEN** the fullscreen controls are not shown

### Requirement: Shortcut keys do not disturb typing
The app MUST NOT react to a single-key shortcut while the teacher types in a text field, or when Ctrl, Alt or Command is held.

Source: Q-05

#### Scenario: Type the letter F
- **GIVEN** a text field has focus
- **WHEN** F is pressed
- **THEN** the letter is typed and fullscreen does not change

#### Scenario: Browser search
- **WHEN** Ctrl+F or Command+F is pressed
- **THEN** the app does not change fullscreen and does not block the browser's search

### Requirement: Short messages
The app SHALL show messages in the bottom-right corner, above any open drawer, and announce them politely to screen readers. A message SHALL disappear by itself. A new message SHALL replace the one on screen.

Source: REQ-111, UI-018

#### Scenario: Message while the drawer is open
- **GIVEN** the drawer is open
- **WHEN** an action produces a message
- **THEN** the message is visible above the drawer and is announced without moving focus

#### Scenario: Two messages in a row
- **GIVEN** a message is on screen
- **WHEN** another message is produced
- **THEN** only the newer message is shown, for its full display time

### Requirement: No control is cut off on narrow screens
Every control SHALL be reachable at viewport widths from 320 px, without horizontal scrolling. The app MUST NOT prevent the browser from zooming.

Source: DEC-011, DEF-009, DEF-013, GAP-03, GAP-20

#### Scenario: Narrow viewport
- **GIVEN** the viewport is 320 px wide
- **WHEN** the lobby is shown, and then the drawer
- **THEN** every control lies fully inside the viewport width and the page does not scroll sideways

#### Scenario: Zoom
- **WHEN** the teacher zooms with the browser
- **THEN** the page is enlarged

### Requirement: Controls state their name and status
Every control SHALL have a Vietnamese name available to assistive technology, including controls that show only an icon. Controls that select or switch something SHALL expose whether they are active.

Source: DEF-013

#### Scenario: Icon-only control
- **WHEN** a screen reader reaches an icon-only control
- **THEN** it reads a Vietnamese name that describes the action

#### Scenario: Selected option
- **WHEN** a screen reader reaches a set of options with one selected
- **THEN** it reports which option is selected

### Requirement: Drawer tabs
The settings drawer SHALL group its content in tabs that work with pointer and keyboard. It SHALL open on the class tab first, and on the last used tab later in the same visit. When it opens because nobody can be picked, it SHALL show the class tab.

Source: UI-011, GAP-19, EVID-116, DEF-006

#### Scenario: Last tab is remembered
- **GIVEN** the teacher has chosen the display tab
- **WHEN** the drawer is closed and opened again
- **THEN** the display tab is shown

#### Scenario: New visit
- **GIVEN** the teacher has chosen the display tab
- **WHEN** the page is reloaded and the drawer is opened
- **THEN** the class tab is shown

#### Scenario: Keyboard
- **GIVEN** a tab has focus
- **WHEN** the right or left arrow key is pressed
- **THEN** the neighboring tab is selected and has focus

#### Scenario: Nobody can be picked
- **GIVEN** the teacher has last used the display tab, and nobody can be picked
- **WHEN** the teacher asks for a turn
- **THEN** the drawer opens on the class tab

### Requirement: A tab starts at its top
When the teacher changes the tab of the settings drawer, the new tab SHALL be shown from its top, however far the one before was scrolled.

Source: UI-011

#### Scenario: Long tab before
- **GIVEN** the class tab is scrolled to its end
- **WHEN** the teacher chooses the question tab, or goes to it with an arrow key
- **THEN** the question tab is shown from its top
