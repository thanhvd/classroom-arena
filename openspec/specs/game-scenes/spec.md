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

### Requirement: Marble race with every student
In the marble race every student who can be called SHALL be a marble with the roll number in the color of the student. The marbles SHALL roll down a long course with pegs, bars, a windmill and red bumpers to a finish line, and the picture SHALL follow the leaders.

Source: REQ-056

#### Scenario: Before and after the change of places
- **GIVEN** 1, 3, 35 or 60 students can be called
- **WHEN** the race is shown before the start and when the gate opens
- **THEN** there is exactly one marble for each of them, with the roll number

#### Scenario: Way to the finish
- **WHEN** a turn runs
- **THEN** the story passes the gate, the windmill, the bumpers and the finish, in this order

### Requirement: The first marbles are the picked students
The marbles of the drawn students SHALL cross the line first, in the order in which they were drawn, and one after the other. After the last of them the finish SHALL stay closed, and the turn SHALL end soon.

Source: REQ-056, MAP-01, REQ-043

#### Scenario: Any winner
- **GIVEN** 1, 2, 3 or 12 students and any of them drawn
- **WHEN** the race has ended
- **THEN** this student has crossed the line, and nobody else

#### Scenario: Three of sixty
- **GIVEN** 60 students, a turn size of 3 and any turn length
- **WHEN** the race has ended
- **THEN** the three drawn students have finished in the order of the result

### Requirement: The board shows who finished
Below the finish line a board SHALL show roll number and short name of each marble that has finished, in their order. Nothing SHALL cover them, and at 1280 x 720 px the names SHALL be at least 48 px high, unless a name is too long for that.

Source: REQ-056, GAP-01, DEC-011

#### Scenario: Three winners on many screens
- **GIVEN** 35 students and a viewport of 320 x 640, 568 x 320, 1280 x 720 or 1920 x 1080 px
- **WHEN** the race has ended
- **THEN** the board shows the picked students and nobody else, inside the picture, and no other text covers them

#### Scenario: The next marble arrives
- **GIVEN** three students are drawn and the first of them is on the board
- **WHEN** the next marble rolls to its place
- **THEN** it passes behind the name that is there

### Requirement: The race does not tell its result early
Before a marble has finished, picture, story texts and sounds MUST NOT mark it as a winner. No marble SHALL be treated differently because of the draw. A marble far ahead of the fifth SHALL roll more slowly, whoever it is, so that the order can change until shortly before the finish.

Source: MAP-01, REQ-056

#### Scenario: Marbles look alike
- **GIVEN** a race that nobody has finished yet
- **WHEN** any picture of it is shown
- **THEN** all marbles have the same size, ring, trail and dot on the map, and the board is empty

#### Scenario: Ticks
- **WHEN** a tick is heard during the race
- **THEN** the marble in front has just hit something, whoever it is

#### Scenario: Other winners
- **GIVEN** the same course of a race with other drawn students
- **WHEN** both are compared before the finish
- **THEN** they differ only in who is which marble

#### Scenario: Leader before the end
- **GIVEN** many races with 35 students
- **WHEN** 3 seconds are left before the finish
- **THEN** the leader is often not the one who wins

### Requirement: Map and list of the first five
The marble race SHALL show a map with the way each marble has come, and from the opening of the gate a list of the first five with number and short name. The list SHALL change at most every 0.4 seconds, so that it can be read.

Source: REQ-056

#### Scenario: Order in the list
- **GIVEN** 35 students
- **WHEN** a race runs
- **THEN** the list names the marbles that are lowest on the course, the leader first

#### Scenario: Map
- **GIVEN** 12 students
- **WHEN** a race has ended
- **THEN** the map has 12 dots, and those of the first marbles are at its end

### Requirement: The marbles stay on the course
No marble SHALL leave the course, pass through a piece of it, or get stuck. If a race does not get on, it SHALL still end.

Source: REQ-056, REQ-057

#### Scenario: Many races
- **GIVEN** races with 1, 2, 3, 35 and 60 marbles and every turn length
- **WHEN** they have run until all marbles have arrived
- **THEN** none has crossed a wall or a bar, and each has reached the bumpers

#### Scenario: Blocked course
- **GIVEN** a course that no marble can pass
- **WHEN** a race runs on it
- **THEN** it ends with the needed number of marbles over the line

### Requirement: Length of the race
A turn with the marble race SHALL take about as long as the setting. It MAY be up to 3 seconds longer, because the race decides when the marbles finish.

Source: REQ-057, REQ-096, GAP-06

#### Scenario: Each length
- **GIVEN** 1 to 35 students, 1 to 3 of them drawn, and 8, 15 or 20 seconds
- **WHEN** a turn runs
- **THEN** it lasts at most 1 second less and 3 seconds more than the setting

### Requirement: The race can be heard and felt
With sound on, hits of the leader and of the bumpers SHALL be heard, at most ten a second. When a picked marble crosses the line the picture SHALL light up and shake, as strongly as the settings allow, unless it did so less than one second before.

Source: REQ-088, REQ-094, REQ-095

#### Scenario: Bumpers and finish
- **WHEN** marbles reach the bumpers and one crosses the line
- **THEN** the bumpers sound, and the picture lights up in the moment of the finish

#### Scenario: Three finishes
- **GIVEN** three students are drawn
- **WHEN** their marbles cross the line
- **THEN** the first finish lights up, and each later one that is at least a second after the last that did

### Requirement: The race does not flash
The race MUST NOT flash more than three times a second on more than a quarter of any 10 degree field of view (WCAG 2.3.1). Therefore numbers and rings SHALL be faint on marbles that cross the picture quickly. In the still pictures of reduced motion they SHALL be clear.

Source: DEC-011, REQ-095

#### Scenario: Whole turns
- **GIVEN** 3, 4, 12 or 60 students, both themes, and 1280 x 720 or 1920 x 1080 px
- **WHEN** a turn with the strongest effects is measured
- **THEN** the largest share stays below a quarter

#### Scenario: Still pictures
- **GIVEN** reduced motion is on
- **WHEN** a turn runs
- **THEN** each story text has one picture of its own with clear numbers, and the last one shows the picked students on the board
