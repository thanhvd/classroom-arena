# Spec Delta

## MODIFIED Requirements

### Requirement: Controls on the stage
Theme, sound, fullscreen and settings SHALL be available on the stage, also during a turn. The stage SHALL use the active theme.

Source: UI-006, REQ-091

#### Scenario: Change the theme during a turn
- **GIVEN** a turn is running
- **WHEN** the teacher changes the theme
- **THEN** the stage and the scene change their colors and the turn goes on

### Requirement: Reduced motion
When the system or the settings of the app ask for reduced motion, a turn SHALL show a still picture for each story point instead of moving pictures. Length, texts, picked students and result SHALL be the same. The live name SHALL stay empty until the last story point, because beside a still picture a passing name would look like the result.

Source: DEC-011, REQ-095

#### Scenario: Turn with reduced motion
- **GIVEN** the system or the app asks for reduced motion
- **WHEN** a turn runs
- **THEN** the picture changes only together with a story text, and the last one shows all drawn students

#### Scenario: Live name with reduced motion
- **GIVEN** the system or the app asks for reduced motion
- **WHEN** the wheel has not yet stopped for the last time
- **THEN** no live name is shown, and from the last stop on it is that of the picked student
