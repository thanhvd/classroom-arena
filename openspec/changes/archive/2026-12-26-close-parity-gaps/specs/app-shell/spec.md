# app-shell Delta Specification

## ADDED Requirements

### Requirement: A tab starts at its top
When the teacher changes the tab of the settings drawer, the new tab SHALL be shown from its top, however far the one before was scrolled.

Source: UI-011

#### Scenario: Long tab before
- **GIVEN** the class tab is scrolled to its end
- **WHEN** the teacher chooses the question tab, or goes to it with an arrow key
- **THEN** the question tab is shown from its top
