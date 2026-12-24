# Spec Delta

## MODIFIED Requirements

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
