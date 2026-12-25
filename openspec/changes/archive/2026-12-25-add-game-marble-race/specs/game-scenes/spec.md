# Spec Delta

## ADDED Requirements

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
