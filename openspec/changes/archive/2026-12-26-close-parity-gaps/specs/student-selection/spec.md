# student-selection Delta Specification

## ADDED Requirements

### Requirement: The settings open where the reason can be solved
When the settings open because nobody can be picked, they SHALL show the part that solves it without scrolling: the called list with its reset, the attendance list or the name list. The message MUST NOT cover the reset. The focus SHALL be on the title of that part. Pressing Space or Enter again MUST NOT change anything or move the part out of view.

Source: REQ-046, REQ-032, DEF-006

#### Scenario: Everybody has been called
- **GIVEN** 35 or 60 called students and a viewport of 1366 x 768, 1280 x 720, 390 x 844 or 568 x 320 px
- **WHEN** the teacher starts a turn
- **THEN** the title of the called list has the focus, and the title and the reset are completely in view and not covered by the message

#### Scenario: Everybody is absent
- **GIVEN** 35 absent students
- **WHEN** the teacher starts a turn
- **THEN** the attendance list is in view, and its title has the focus

#### Scenario: Class without students
- **GIVEN** the active class has no students
- **WHEN** the teacher starts a turn
- **THEN** the name list is in view, and its title has the focus

#### Scenario: After the last turn of a round
- **GIVEN** the result of a turn after which everybody has been called
- **WHEN** the teacher records it and goes on
- **THEN** the called list with its reset is in view, and its title has the focus

#### Scenario: Key pressed twice
- **GIVEN** everybody has been called
- **WHEN** the teacher presses Space or Enter to start a turn, and then again
- **THEN** no question opens, the called list is unchanged, and its reset is still in view

#### Scenario: Settings button
- **GIVEN** everybody has been called
- **WHEN** the teacher opens the settings with their button
- **THEN** they open at the top of the last used tab, with the focus on the close button

### Requirement: The reset stands above the called students
The reset of the called list SHALL stand between the title of the list and the names, so that it does not move down as the list grows.

Source: REQ-032

#### Scenario: Whole class called
- **GIVEN** 60 called students
- **WHEN** the class settings are shown
- **THEN** the reset stands above the first name, and is the first control after the title for the keyboard
