# Spec Delta

## ADDED Requirements

### Requirement: Passing the clock with the whole class
Before the start the game SHALL show every student who can be called around a table, with the roll number in the color of the student. Up to 12 students SHALL also have their short name below. An alarm clock with a full arc SHALL stand in the middle.

Source: REQ-064, GAP-01, GAP-04

#### Scenario: Before the start of the clock game
- **GIVEN** 1, 2, 3, 12, 13, 35 or 60 students can be called
- **WHEN** the game is shown before the start, on any supported screen
- **THEN** there is one place for each of them inside the picture, in the order of the list around the table, none touches another one or the clock, and nobody is labeled

### Requirement: The clock goes around the table
After the start the clock SHALL jump from student to student around the table in one direction. Each jump SHALL take at least 0.4 seconds, and the clock SHALL then be at one student, as near to this one as the table allows. On the edge a jump SHALL be no longer than about a sixth of the way around, but at least to the next student.

Source: REQ-064

#### Scenario: Around the table
- **GIVEN** 12, 35 or 60 students
- **WHEN** the clock is passed around the table
- **THEN** it comes to rest beside one student after the other, always in the same direction, and covers no number and no name

### Requirement: Who has the clock at the edge
While the clock rests at the edge, the student who has it SHALL have a bright ring, and a line SHALL lead from there to the clock. Both SHALL be there from the landing until the next jump begins, for at least 0.14 seconds, and at least 0.25 seconds in turns of 15 and 20 seconds. The line MUST NOT cross another student or a name.

Source: REQ-064

#### Scenario: Ring and line at the edge
- **GIVEN** 1 to 60 students and any supported screen
- **WHEN** the clock rests at the edge
- **THEN** ring and line show one student, and nobody else is nearer to the clock unless it stands in a corner of the table

### Requirement: The arc shows the time that is left
The arc around the clock SHALL show the time until the clock rings for the first time, as a share of the whole time until then. It SHALL shrink evenly, never grow, and be empty exactly when the clock rings.

Source: REQ-064

#### Scenario: Arc and ring
- **GIVEN** any number of students, any turn size and any turn length
- **WHEN** a turn runs
- **THEN** half of the arc is left after half of the time until the first ring, it is empty at this ring and not before, and stays empty

### Requirement: Five stay in play
After about a third of the time until the first ring, five students SHALL move to the middle of the table, and the clock SHALL jump only among them, from each to any other. The drawn students SHALL be among the five. Every student SHALL have the same chance to be there. With five students or fewer all SHALL move to the middle.

Source: REQ-064, MAP-01

#### Scenario: Five of many
- **GIVEN** 6, 12, 35 or 60 students
- **WHEN** the five have reached the middle
- **THEN** there are exactly five, in the order of the list, the clock is at one of them, and their places at the edge are empty

#### Scenario: Same chance to stay in play
- **GIVEN** many turns with 6, 12 or 35 students
- **WHEN** those in the middle are counted
- **THEN** each student has been there about equally often

#### Scenario: Small class
- **GIVEN** 1 to 5 students
- **WHEN** a turn runs
- **THEN** all of them move to the middle, and no text and no label speaks of others who are safe

### Requirement: The others are safe
As soon as five are in the middle, all others SHALL be labeled "An toàn". Up to 12 students the label SHALL stand below each name. In a larger class the others SHALL be paler, and one line on the table SHALL say "An toàn" and how many they are. The label MUST NOT cover a number or a name.

Source: REQ-064, GAP-01

#### Scenario: Labels in a small and in a large class
- **GIVEN** 6, 12, 13, 35 or 60 students, any supported screen from 320 px width, with 100 or 150% text
- **WHEN** the five are in the middle
- **THEN** each of the others can be seen to be safe, the number in the line is right, and no label touches a number, a name or the clock at rest

### Requirement: Names of those in play
While five are in play, each of them SHALL have number and short name. No name MUST touch another one, and the clock MUST NOT cover any while it is at a student.

Source: REQ-064, GAP-01, DEC-011

#### Scenario: Names on many screens in the clock game
- **GIVEN** 1, 5, 12 or 60 students, also with very long names, and any supported screen from 320 px width, with 100 or 150% text
- **WHEN** the clock is at one of the five
- **THEN** all their names lie inside the picture, and nothing covers them

### Requirement: The last jump decides
Within the last seventh of the arc the clock SHALL jump exactly once more, in every turn. It SHALL come down on the student who was drawn first, which can be the same one who had it. At least 0.8 seconds before this jump begins, a story text SHALL say that the clock rings after one more jump, and until then the clock SHALL rest.

Source: REQ-064, MAP-01

#### Scenario: To another student or on the spot
- **GIVEN** many turns with five in play
- **WHEN** the last jump begins
- **THEN** the clock comes down on another student in about four of five turns and on the same one in the others, and each jump has the same height, length and sound

### Requirement: The clock rings for each drawn student
When the arc is empty, the clock SHALL ring at the student who has it. With two or three drawn students it SHALL then jump to each of the others and ring there, in the drawn order, without a new arc. It SHALL make waves only while it rests, not on its way. Who has been called SHALL keep a mark with the place in this order.

Source: REQ-064, MAP-01, REQ-043

#### Scenario: Three of sixty in the clock game
- **GIVEN** 60 students, a turn size of 3 and any turn length
- **WHEN** the arc is empty
- **THEN** the clock rings three times, at the students of the result in their order, and nobody else has a mark

### Requirement: Signs of those who are called
At the end each drawn student SHALL have a sign with number and short name, from top to bottom in the drawn order, with two or three also with the place in this order. The clock SHALL stand beside or above the signs. At 1280 x 720 px a name SHALL be at least 48 px high, unless it is too long for that. The last story text SHALL name the drawn students.

Source: REQ-064, GAP-01, DEC-011

#### Scenario: Any student can have the clock at the end
- **GIVEN** 1, 2, 3, 5 or 12 students and any of them drawn
- **WHEN** the turn has ended
- **THEN** this student has a sign, and nobody else is in the picture

#### Scenario: Signs of the clock game on many screens
- **GIVEN** 35 students, also with equal or very long names, and a viewport of 320 x 640, 568 x 320, 1280 x 720 or 1920 x 1080 px
- **WHEN** the turn has ended
- **THEN** each sign lies inside the picture with a name that fits, and the clock covers none of them

### Requirement: The clock game tells nothing early
Until five are in the middle, nothing MUST tell who they will be. Until the last jump, nothing MUST tell who of them is drawn: not how often or how long somebody has the clock, direction, rhythm, distance, place, story texts or sounds. Seen before the last jump, each of them SHALL have the same chance, also the one who has the clock.

Source: MAP-01

#### Scenario: Same turn with another result in the clock game
- **GIVEN** turns with 2, 3, 5, 12 or 35 students and the same dice, that differ only in which of the same five is drawn
- **WHEN** their pictures, sounds and texts are compared
- **THEN** they are equal until the last jump

#### Scenario: Before the five are known
- **GIVEN** turns with the same dice and any two results
- **WHEN** their pictures are compared
- **THEN** they are equal until the five leave their places

#### Scenario: No pattern to learn
- **GIVEN** many turns with any turn size
- **WHEN** the drawn student is compared with who has the clock before the last jump, who had it most often, longest or never, who is next to it or farthest away, and with each place in the middle
- **THEN** each guess is right about as often as chance among those in play says

### Requirement: Length of the clock game
A turn with the clock SHALL last as long as the setting, however many students are drawn.

Source: REQ-096, GAP-06

#### Scenario: Each setting in the clock game
- **WHEN** a turn runs with 8, 15 or 20 seconds and one to three students
- **THEN** it lasts 8, 15 or 20 seconds

### Requirement: The clock can be heard and felt
With sound on, each jump SHALL be heard when the clock comes down, and each ring as a ringing alarm clock. With the last ring the picture SHALL light up and shake, as strongly as the settings allow.

Source: REQ-088, REQ-094, REQ-095

#### Scenario: Sounds of the clock
- **GIVEN** a turn with 35 students
- **WHEN** it runs
- **THEN** a short sound comes with each landing before the first ring, a ringing one for each drawn student, and there is no other one

### Requirement: The clock game does not flash
The clock game MUST NOT flash more than three times a second on more than a quarter of any 10 degree field of view (WCAG 2.3.1). This SHALL hold for wide system fonts, too.

Source: DEC-011, REQ-095

#### Scenario: Whole turns of the clock game
- **GIVEN** 3, 4, 8, 12, 35 or 60 students, turns of 8, 15 and 20 seconds, on 16:9 and 4:3 screens, in both themes and with 100 or 150% text
- **WHEN** a turn with the strongest effects is measured
- **THEN** the largest share stays below a quarter

#### Scenario: Still pictures of the clock game
- **GIVEN** reduced motion is on
- **WHEN** a turn runs
- **THEN** each story text has one picture of its own that shows what it speaks of: the class with the clock, the five in the middle, the clock before its last jump, the first ring when several are drawn, and the signs
