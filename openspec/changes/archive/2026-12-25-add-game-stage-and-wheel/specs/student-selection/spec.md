# Spec Delta

## MODIFIED Requirements

### Requirement: Nobody can be picked
When no student is eligible, a turn SHALL pick nobody, and the lobby SHALL say why and what the teacher can do. When a turn is requested, no game SHALL start, a message SHALL give the same reason, and the settings SHALL open.

Source: REQ-046, DEF-006

#### Scenario: Everyone present has been called
- **GIVEN** no-repeat is on, and every student is either called or absent
- **WHEN** the lobby is shown
- **THEN** it says so and names the reset of the called list, and a draw picks nobody

#### Scenario: Everyone is absent
- **GIVEN** every student is absent
- **WHEN** the lobby is shown
- **THEN** it points to the attendance list, and a draw picks nobody

#### Scenario: Class without students
- **GIVEN** the active class has no students
- **WHEN** the lobby is shown
- **THEN** it asks for a name list, and a draw picks nobody

#### Scenario: A turn is requested
- **GIVEN** a stage is open and nobody can be picked, for any of these reasons
- **WHEN** the teacher starts a turn
- **THEN** no game starts, a message gives the reason, the class settings open, and the stage shows the reason in place of the game
