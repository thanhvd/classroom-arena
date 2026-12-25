# game-scenes Specification

## Purpose

Describes what the class sees in each game, and guarantees that every game ends visibly on the students who were drawn. It starts with the wheel.

## Requirements

### Requirement: A game ends on the drawn students
At the end of a turn every game SHALL show the drawn students, and nobody else, as the picked ones. All of them SHALL be visible inside the picture. This SHALL hold for 1 to 3 picked out of 1 to 60 students.

Source: MAP-01, REQ-066

#### Scenario: Every class size
- **GIVEN** classes of 1, 2, 3, 12, 35 and 60 students and every possible winner
- **WHEN** a turn has reached its end
- **THEN** the game shows the drawn students as picked

### Requirement: A turn starts with the picture shown before it
The first picture of a turn SHALL be the one that was shown before the start, so that nothing jumps and nothing hints at the draw.

Source: MAP-01

#### Scenario: Start
- **GIVEN** a game shows its picture before the start
- **WHEN** a turn starts, whoever has been drawn and whatever its length is
- **THEN** the first picture is the same

### Requirement: Student color
Where a game or the result shows a student in a color, the color SHALL follow the position in the name list, so that a student has the same color everywhere. Text on it SHALL be readable in both themes.

Source: GAP-04

#### Scenario: Absent students
- **GIVEN** the first student is absent
- **WHEN** the wheel and then the result are shown
- **THEN** the second student has the color of the second place in both

### Requirement: Wheel with one sector per student
The wheel SHALL have one sector of equal size for each student who can be called, with roll number and name, and a pointer.

Source: REQ-066

#### Scenario: Class with absent and called students
- **GIVEN** a class of 12, of whom one is absent and one has been called
- **WHEN** the wheel is shown
- **THEN** it has ten sectors, without these two

#### Scenario: One student left
- **GIVEN** one student can be called
- **WHEN** a turn runs
- **THEN** the wheel turns with a single sector and stops on this student

### Requirement: The wheel stops on the picked students
The wheel SHALL turn, slow down and stop with the pointer clearly inside the sector of the picked student. It SHALL stand still there long enough to be read before the result opens. With two or three students it SHALL stop once for each, and the sectors of the earlier ones SHALL stay marked.

Source: REQ-066, REQ-043

#### Scenario: One of sixty
- **GIVEN** 60 students can be called
- **WHEN** the wheel has stopped
- **THEN** the pointer is well inside the sector of the picked student, and stays there for at least a second

#### Scenario: Three students
- **GIVEN** the turn size is 3
- **WHEN** a turn runs
- **THEN** the wheel stops three times, on three students, who are all marked at the end and are those of the result

#### Scenario: Resize before the stop
- **WHEN** the window is resized while the wheel turns
- **THEN** the wheel stops on the same student

### Requirement: Earlier picks stay visible
With more than 20 students, where the closer picture can leave out marked sectors, the wheel SHALL list the students of the earlier stops with roll number and name inside its own picture. The list MUST NOT cover the pointer, the sector at the pointer or its two neighbors.

Source: REQ-066, DEC-011

#### Scenario: Three of sixty
- **GIVEN** 60 students, a turn size of 3, and a viewport of 320 x 640, 568 x 320, 1280 x 720 or 1920 x 1080 px
- **WHEN** the wheel has stopped for the third time
- **THEN** number and name of all three can be read in the picture, and pointer, picked sector and neighbors are free

#### Scenario: Up to twenty students
- **GIVEN** 20 students and a turn size of 3
- **WHEN** the wheel has stopped for the third time
- **THEN** the whole wheel is visible with three marked sectors, and there is no list

### Requirement: Live name
While the wheel turns, the stage SHALL show the roll number and full name of the student at the pointer in large text.

Source: REQ-066, GAP-01

#### Scenario: At any moment
- **WHEN** the wheel is at any point of a turn
- **THEN** the live name is that of the sector at the pointer, and at the end that of the last picked student

### Requirement: Swipe to spin
A swipe across the wheel by finger, pen or mouse SHALL start a turn with its own first story text. A tap or click on the wheel MUST NOT start one.

Source: REQ-067

#### Scenario: Swipe
- **GIVEN** the wheel stands still
- **WHEN** the teacher drags across it
- **THEN** a turn starts with a text about the swipe and ends in the result

#### Scenario: Tap
- **WHEN** the teacher taps the wheel
- **THEN** no turn starts

#### Scenario: Swipe during a turn
- **GIVEN** the wheel turns
- **WHEN** the teacher swipes again
- **THEN** the running turn is not changed

### Requirement: Names on the wheel stay readable
The names on the wheel SHALL be as large as their sectors allow, and sharp at any size and angle. With more than 20 students they SHALL be reduced to the given name; the roll number tells equal ones apart.

Source: REQ-068, GAP-01

#### Scenario: Large class
- **GIVEN** 35 students
- **WHEN** the wheel is shown
- **THEN** each sector has the roll number and the given name

#### Scenario: Small class
- **GIVEN** 12 students
- **WHEN** the wheel is shown
- **THEN** each sector has the roll number and the last two words of the name, or the full name when these are not unique in the class

#### Scenario: Text inside the sector
- **GIVEN** 1 to 60 students, some with very long names
- **WHEN** the wheel is shown
- **THEN** no name crosses the edge of its sector or of the wheel

### Requirement: The picture moves closer in a large class
With more than 20 students the picture SHALL move closer to the pointer while the wheel slows down, so that the names there can be read when it stops. Other sectors MAY leave the picture then. Before that the whole wheel SHALL be visible.

Source: REQ-066, DEC-011

#### Scenario: Sixty students
- **GIVEN** 60 students and a viewport of 1280 x 720 px
- **WHEN** the wheel has stopped
- **THEN** the name at the pointer has a text size of at least 24 px

### Requirement: No strong flashing
The moving wheel MUST NOT flash more than three times a second on more than a quarter of any 10 degree field of view (WCAG 2.3.1). Therefore the sector colors SHALL be close in brightness and none a saturated red, and names, lines and marks SHALL be faint while more than two sectors pass the pointer in a second.

Source: DEC-011

#### Scenario: Brightness
- **WHEN** any two sector colors are compared
- **THEN** their relative luminance differs by less than 0.1, also under the faint names

#### Scenario: Names while the wheel turns
- **GIVEN** 1 to 60 students
- **WHEN** more than two sectors pass the pointer in a second
- **THEN** names, lines and marks are faint, and they are clear again before each stop

### Requirement: The wheel can be heard and felt
With sound on, the wheel SHALL tick when sectors pass the pointer, at most 17 times a second, and slower as it slows down. At each stop the picture SHALL light up and shake once, as strongly as the settings allow, and be calm again within half a second.

Source: REQ-066, REQ-088, REQ-094

#### Scenario: Slowing down
- **GIVEN** 1, 12 or 60 students
- **WHEN** the wheel slows down and stands still
- **THEN** the ticks come further and further apart, each at the moment a sector passes, and none comes while it stands still

#### Scenario: Stop
- **WHEN** the wheel stops on a student
- **THEN** the picture lights up and shakes, and half a second later it stands still with the same student at the pointer
