# presentation-settings Specification

## Purpose

Lets the teacher adapt how the app looks and sounds to the room, such as a bright projector or a dark classroom. It starts with the theme.

## Requirements

### Requirement: Switch between light and dark theme
The app SHALL offer a light and a dark theme in the toolbar and in the settings drawer. The choice SHALL apply at once to every screen and SHALL be saved. The default SHALL be light.

Source: REQ-091

#### Scenario: Switch in the toolbar
- **GIVEN** the light theme is active
- **WHEN** the teacher uses the theme control in the toolbar
- **THEN** the lobby and the drawer use the dark theme, and the drawer shows dark as selected

#### Scenario: Switch in the drawer
- **GIVEN** the dark theme is active
- **WHEN** the teacher selects light in the drawer
- **THEN** the whole app changes to light

#### Scenario: Theme after a reload
- **GIVEN** the teacher has chosen dark
- **WHEN** the page is reloaded
- **THEN** the app opens in the dark theme

#### Scenario: First run
- **GIVEN** no saved data exists
- **WHEN** the app opens
- **THEN** the light theme is active, whatever the system preference is
