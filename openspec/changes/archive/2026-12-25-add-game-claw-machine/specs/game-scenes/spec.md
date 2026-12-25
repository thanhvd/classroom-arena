# Spec Delta

## ADDED Requirements

### Requirement: Claw machine with the whole class
Before the start the claw machine SHALL show every student who can be called as a ball in a heap, with the roll number in the color of the student. Up to 12 students SHALL also have their given name on the ball. The claw SHALL be empty and the grip SHALL show 100%.

Source: REQ-065, GAP-01, GAP-04

#### Scenario: Before the start of the claw machine
- **GIVEN** 1, 2, 3, 12, 35 or 60 students can be called
- **WHEN** the machine is shown before the start, on any supported screen
- **THEN** there is one ball for each of them inside the picture, none covers another one, each lies on the ground or on two others, and no mark is shown

### Requirement: The claw lifts several balls
The claw SHALL lift the balls of all drawn students and of others at the same moment. With enough students two others SHALL be among them at 8 seconds, and three to five, by chance, at 15 and 20 seconds, with seven balls at most. In a smaller class all balls SHALL be lifted. Every student SHALL have the same chance to be lifted.

Source: REQ-065, MAP-01

#### Scenario: Number of balls
- **GIVEN** 1 to 60 students, any turn size and any turn length
- **WHEN** many turns are played
- **THEN** each number of others that is allowed appears, and no other one

#### Scenario: Same chance to be lifted
- **GIVEN** many turns with 6, 12 or 35 students
- **WHEN** the lifted balls are counted
- **THEN** each student has been lifted about equally often

### Requirement: Names in the claw
Each ball in the claw SHALL have its roll number and, while it hangs, the short name below it. The number MAY be faint while the claw carries the ball up or to the chute. Names MUST NOT touch each other or be covered by a ball or a line.

Source: REQ-065, GAP-01, DEC-011

#### Scenario: Names on many screens
- **GIVEN** 1, 3, 12 or 35 students, also with very long names, and any supported screen from 320 px width, with 100 or 150% text
- **WHEN** any picture between the lifting and the way to the chute is shown
- **THEN** each ball in the claw has its name inside the picture, and nothing covers it

### Requirement: The grip falls to visible marks
The grip SHALL be shown as a percentage and a bar. It SHALL begin at 100%, never rise, and have one mark for each ball that will fall, shown as soon as the balls hang. A ball SHALL fall when the shown number reaches a mark, and at no other moment. The number SHALL reach 0 when the claw opens above the chute.

Source: REQ-065

#### Scenario: The grip reaches a mark
- **GIVEN** the balls hang in the claw
- **WHEN** the shown number becomes the number of a mark
- **THEN** in this moment exactly one ball leaves the claw, the mark loses its bright color, and no other ball falls before the next mark

#### Scenario: After the last mark
- **GIVEN** the last ball that had to fall has fallen
- **WHEN** the claw moves to the chute
- **THEN** the number stays above 0 until the claw is there, and becomes 0 when it opens

#### Scenario: Everybody in the claw is drawn
- **GIVEN** as many students can be called as are drawn
- **WHEN** a turn runs
- **THEN** there is no mark, no ball falls back, and no text speaks of falling

### Requirement: Balls roll back into the heap
A ball that falls SHALL return to its place in the heap within half a second and stay there like all others. It SHALL say a short line, given out by chance, never the same twice in a turn. The lines MUST fit every student and MUST NOT speak about luck, danger, weight, looks or ability.

Source: REQ-065, DEC-002

#### Scenario: A ball falls
- **WHEN** half a second has passed since the grip reached a mark
- **THEN** the ball lies where it was before the start, its line stands beside it, and the others still hang

### Requirement: The balls open in the drawn order
The drawn balls SHALL be carried to the chute and fall into it together. Then they SHALL come out and open one after the other, in the order in which the students were drawn. What has opened SHALL stay to the end.

Source: REQ-065, MAP-01, REQ-043

#### Scenario: Three of sixty in the claw machine
- **GIVEN** 60 students, a turn size of 3 and any turn length
- **WHEN** the balls open
- **THEN** the signs appear in the order of the result, and all three stand there at the end

### Requirement: Signs of those in the claw
Each opened ball SHALL get a sign with number and short name, from top to bottom in the drawn order, with two or three also with the place in this order. At 1280 x 720 px a name SHALL be at least 48 px high, unless it is too long for that. The last story text SHALL name the drawn students.

Source: REQ-065, GAP-01, DEC-011

#### Scenario: Any student can stay in the claw
- **GIVEN** 1, 2, 3, 4, 5 or 12 students and any of them drawn
- **WHEN** the turn has ended
- **THEN** this student has a sign, and nobody else is in the picture

#### Scenario: Signs of the claw machine on many screens
- **GIVEN** 35 students, also with equal or very long names, and a viewport of 320 x 640, 568 x 320, 1280 x 720 or 1920 x 1080 px
- **WHEN** the turn has ended
- **THEN** each sign lies inside the picture with a name that fits

### Requirement: The claw machine tells nothing early
Until a ball falls, nothing MUST tell whether it will: not its place in the claw, size, movement, order of drawing, the grip, the marks, story texts or sounds. While balls hang in the claw, each of them SHALL have the same chance to stay. The order of the drawn students MUST NOT show before the balls come out of the chute.

Source: MAP-01

#### Scenario: Same turn with another result in the claw
- **GIVEN** turns with 2, 3 or 4 students and the same dice, that differ only in who is drawn
- **WHEN** their pictures, sounds and texts are compared
- **THEN** they are equal until the first ball falls that is not the same in both

#### Scenario: Same students in another order
- **GIVEN** two turns with the same dice and the same three students drawn in another order
- **WHEN** their pictures are compared
- **THEN** they are equal until the first ball comes out of the chute

#### Scenario: No place is better
- **GIVEN** many turns with any turn size
- **WHEN** the balls that stay are compared with the others by their place in the claw, their place in the list, and what hangs beside them
- **THEN** each place has stayed about as often as chance among the hanging balls says, before the first fall and before the last one

### Requirement: Length of the claw machine
A turn with the claw machine SHALL last as long as the setting, however many balls are lifted.

Source: REQ-096, GAP-06

#### Scenario: Each setting in the claw machine
- **WHEN** a turn runs with 8, 15 or 20 seconds and one to three students
- **THEN** it lasts 8, 15 or 20 seconds

### Requirement: The claw machine can be heard and felt
With sound on, the grab, each fall, each landing, the opening of the claw and of each ball SHALL be heard. With the last landing the picture SHALL shake, and with the last ball that opens it SHALL light up and shake, as strongly as the settings allow.

Source: REQ-088, REQ-094, REQ-095

#### Scenario: Sounds of the claw machine
- **GIVEN** a turn with 35 students
- **WHEN** it runs
- **THEN** a short sound comes with the grab, each fall and the release, a deeper one with each landing and each ball that opens, and there is no other one

### Requirement: The claw machine does not flash
The claw machine MUST NOT flash more than three times a second on more than a quarter of any 10 degree field of view (WCAG 2.3.1). This SHALL hold for wide system fonts, too.

Source: DEC-011, REQ-095

#### Scenario: Whole turns of the claw machine
- **GIVEN** 3, 4, 8, 12, 35 or 60 students, turns of 8, 15 and 20 seconds, on 16:9 and 4:3 screens, in both themes and with 100 or 150% text
- **WHEN** a turn with the strongest effects is measured
- **THEN** the largest share stays below a quarter

#### Scenario: Still pictures of the claw machine
- **GIVEN** reduced motion is on
- **WHEN** a turn runs
- **THEN** each story text has one picture of its own that shows what it speaks of: the heap, the hanging balls with the marks, the last mark, the balls that stay, and the signs
