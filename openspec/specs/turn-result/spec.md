# turn-result Specification

## Purpose

Tells the class who was picked and lets the teacher decide whether the turn is recorded and what comes next.

## Requirements

### Requirement: Show who was picked
The result SHALL show the full name and roll number of each picked student in text large enough for the last row. A heading SHALL say how many students are asked to come: one, two or three.

Source: REQ-070, GAP-01, Q-03

#### Scenario: One, two and three students
- **WHEN** a turn has picked one, two or three students
- **THEN** each is shown with full name and roll number, and the heading is the one for this number

#### Scenario: Fewer than the turn size
- **GIVEN** the turn size is 3 and two students are left
- **WHEN** a turn has finished
- **THEN** the result shows both, with the heading for two

### Requirement: Record the turn
The teacher SHALL be able to record the turn with one action. Each picked student's number of calls SHALL rise by one, the student SHALL join the called list if no-repeat was on at the start of the turn, and the result SHALL close.

Source: REQ-071, REQ-045, Q-06

#### Scenario: No-repeat on
- **GIVEN** a result with two of 12 students, and no-repeat on
- **WHEN** the teacher records the turn
- **THEN** both are in the called list with one call more, the result is closed, a message says so, and 10 of 12 can be called

#### Scenario: No-repeat off
- **GIVEN** no-repeat was off when the turn started
- **WHEN** the teacher records the turn
- **THEN** the number of calls rises and the called list is unchanged

#### Scenario: Double click
- **WHEN** the teacher double-clicks the control
- **THEN** the turn is recorded once and no new turn starts

### Requirement: Record the turn and go on
The teacher SHALL be able to record the turn and start the next one with one action. It SHALL record exactly as the action without a next turn does.

Source: REQ-072, GAP-13

#### Scenario: Next turn
- **GIVEN** a result is open
- **WHEN** the teacher records the turn and goes on
- **THEN** the students are recorded once and the next turn runs, without them if no-repeat is on

#### Scenario: Until everybody has been called
- **GIVEN** three students can be called, and no-repeat is on
- **WHEN** the teacher goes on after each turn
- **THEN** each is picked once, and after the third no turn starts, a message says that everybody has been called, and the settings open on the class tab

#### Scenario: Nobody is left and the turn could not be saved
- **GIVEN** the result shows the last students who can be called, and the device refuses to save
- **WHEN** the teacher records the turn and goes on
- **THEN** one message says both that the change was not saved and that everybody has been called, and it stays long enough to read both

### Requirement: Close without recording
The teacher SHALL be able to close the result with a control or with Esc. Nothing SHALL be recorded, and the students can be picked again.

Source: REQ-073, REQ-100

#### Scenario: Close and Esc
- **WHEN** the teacher closes the result, or presses Esc
- **THEN** the stage is ready for the next turn and the saved data is unchanged

### Requirement: Recording survives a second window
When another window has saved newer data, the turn SHALL be recorded in that newer data, so that neither is lost. When another window has deleted the class, nothing SHALL be recorded and a message SHALL say so.

Source: REQ-071, REQ-101

#### Scenario: Another window has saved first
- **GIVEN** a result is open, and another window has saved a new class that this one has not noticed yet
- **WHEN** the teacher records the turn
- **THEN** the saved data has the new class and the recorded turn

#### Scenario: Class is gone
- **GIVEN** a result is open and another window has deleted the class
- **WHEN** the teacher records the turn, or records it and goes on
- **THEN** the result closes, a message says that the class was deleted, and no turn starts

#### Scenario: Class is deleted while the result is open
- **GIVEN** a result is open
- **WHEN** another window deletes the class and this one notices it
- **THEN** the result stays open for the class to see, and recording it says that nothing was recorded

#### Scenario: Storage is full
- **GIVEN** the device storage is full
- **WHEN** the teacher records the turn
- **THEN** the students count as called for this visit and a message says that this could not be saved

### Requirement: Only students of the class are recorded
A picked student who is no longer in the class when the turn is recorded SHALL NOT be recorded. A message SHALL name these students, and MUST NOT say that they were recorded. The others SHALL be recorded.

Source: REQ-071, REQ-101

#### Scenario: One of three has gone
- **GIVEN** a result with three students, and another window has corrected the name of one, which makes a new student
- **WHEN** the teacher records the turn
- **THEN** two have one call more, and the message names them as recorded and the third as not recorded

#### Scenario: Nobody is left
- **GIVEN** the only picked student was removed from the list during the turn
- **WHEN** the teacher records the turn
- **THEN** nothing is recorded, no unknown student joins the called list, and the message says so

### Requirement: The result uses up the designation
When the result opens, the designation the turn started with SHALL end, whether the turn is recorded or not. A choice made during the turn SHALL stay for the next one.

Source: REQ-028, Q-01

#### Scenario: Result is closed without recording
- **GIVEN** a turn with a designated student has finished
- **WHEN** the teacher closes the result
- **THEN** nobody is designated

### Requirement: The result reaches everybody
The result SHALL take the focus without putting it on a control, so that a key press meant for the game does not record or discard it. Screen readers SHALL read heading, names and roll numbers. Afterwards the focus SHALL be on the start button.

Source: REQ-099, DEF-013

#### Scenario: Screen reader
- **WHEN** the result opens
- **THEN** the focus is on the names, inside a dialog named by the heading

#### Scenario: After closing
- **WHEN** the result has been closed or recorded
- **THEN** the start button has the focus

### Requirement: The result fits every supported screen
Names and controls of the result SHALL lie inside the viewport width from 320 px, and SHALL be reachable by scrolling on a low screen. Long names SHALL stay fully visible. At 1280 px and more a name SHALL have a text size of at least 48 px.

Source: DEC-011, GAP-03

#### Scenario: Small screens
- **GIVEN** three picked students with very long names, and a viewport of 320 x 640 or 568 x 320 px
- **WHEN** the result opens
- **THEN** no name or control is cut off, and each control can be reached
