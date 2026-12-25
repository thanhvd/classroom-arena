# Spec Delta

## MODIFIED Requirements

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
