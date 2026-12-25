# Spec Delta

## ADDED Requirements

### Requirement: The class at the start of the game of statues
Before the start the game SHALL show every student who can be called to the left of a line, as a small figure with the roll number in the color of the student. Up to 12 students SHALL also have their short name below. A sign beyond the line SHALL say "SẴN SÀNG", without a shape.

Source: REQ-060, GAP-01, GAP-04

#### Scenario: Before the start of the game of statues
- **GIVEN** 1, 2, 3, 12, 13, 35 or 60 students can be called
- **WHEN** the game is shown before the start, on any supported screen
- **THEN** there is one figure for each of them inside the picture, in the order of the list, none touches another one, the line or the sign, and no signal is given yet

### Requirement: Five signals
After the start the sign SHALL say, in this order: go, wait, stop, go, stop. Each kind SHALL have its own word ("ĐI NÀO", "KHOAN…", "ĐỨNG IM"), its own shape (arrow, triangle, octagon) and its own color, so that it is understood without seeing colors. Two changes SHALL be at least 0.6 seconds apart. The sign MUST NOT cover a student.

Source: REQ-060, DEC-011

#### Scenario: Order of the signals
- **GIVEN** any number of students, any turn size and any turn length
- **WHEN** a turn runs
- **THEN** the sign says ready, go, wait, stop, go, stop, and nothing else, and keeps the last one until the end

#### Scenario: Signals without colors
- **WHEN** the pictures of go, wait and stop are compared without their colors
- **THEN** each has another word and another shape

### Requirement: All walk and all stand still
While the sign says go, all students SHALL walk towards the line; while it says wait, they SHALL go on more slowly. While it says stop, nobody before the line SHALL move, and each SHALL stand as a statue: on a plinth, with arms in a pose. Nobody SHALL walk back, and nobody SHALL stand on top of another one while the sign says stop.

Source: REQ-060

#### Scenario: Walking and standing
- **GIVEN** 1, 4, 12, 35 or 60 students
- **WHEN** the first three signals are shown
- **THEN** each student gets nearer to the line with go, less fast with wait, and stands on a plinth with stop, and nobody has crossed the line

### Requirement: Numbers and names on the way
Whenever the sign says ready or stop, every number and every name in the picture SHALL have its full strength. While the class walks, names SHALL be a little fainter; with the second go, those of the four SHALL fade out until its middle, and SHALL NOT disappear at once. In a class of more than 12 the numbers SHALL be faint while the class runs across the line with the second go, and never otherwise.

Source: REQ-060, DEC-011

#### Scenario: Faint only on the way
- **GIVEN** 12, 13 or 60 students
- **WHEN** a turn runs until the second stop
- **THEN** numbers and names are fully visible at the start, at both stops and in the first picture of the second go, and in between only those of students on the way are fainter

### Requirement: Most cross the line
With the second go all but four students SHALL cross the line and stay visible beyond it. A text there SHALL say "Qua vạch rồi" and their number as soon as all of them have arrived. The four SHALL stop before the line, all equally far from it, equally large and in the order of the list. With four students or fewer all SHALL stop before the line, and no text SHALL speak of others who have crossed it.

Source: REQ-060

#### Scenario: Four of many
- **GIVEN** 5, 12, 35 or 60 students
- **WHEN** the sign says stop for the second time
- **THEN** exactly four stand before the line, all others are beyond it, no figure touches another one, and the number in the text is right

#### Scenario: Small class of statues
- **GIVEN** 1 to 4 students
- **WHEN** a turn runs
- **THEN** all of them stand before the line at the end, and no text says that somebody has crossed it

### Requirement: Same chance to be among the four
The drawn students SHALL be among the four. Every student SHALL have the same chance to be there. Until the second go nothing SHALL show who the four will be. After it, the class sees who falls behind, but this SHALL say nothing about who of the four is drawn.

Source: REQ-060, MAP-01

#### Scenario: Each student equally often
- **GIVEN** many turns with 5, 12 or 35 students
- **WHEN** those who stand before the line at the end are counted
- **THEN** each student has been there about equally often

### Requirement: Names of the four
From the second stop on each of the four SHALL have the short name beside the figure, large, at a place where nothing covers it, neither the lamp light nor the butterfly. At 1280 x 720 px a name SHALL be at least 48 px high, unless it is too long for that.

Source: REQ-060, GAP-01, DEC-011

#### Scenario: Names on many screens in the game of statues
- **GIVEN** 1, 4, 12 or 60 students, also with very long names, and any supported screen from 320 px width, with 100 or 150% text
- **WHEN** the four stand before the line
- **THEN** all their names lie inside the picture, none touches another one, and nothing covers them

### Requirement: The lamp passes all four
After the second stop a light from the sign and a butterfly in it SHALL pass the four from one end to the other, in either direction, and stop at each. In longer turns they SHALL then go on to others in any order. Until it sits down, the butterfly SHALL keep a distance from everybody. Each stop SHALL last at most about 1.2 seconds.

Source: REQ-060

#### Scenario: Light on each of the four
- **GIVEN** 1 to 60 students, any turn size and any turn length
- **WHEN** the second stop is shown
- **THEN** the light has been on each of the four before the butterfly sits down for the first time, and the butterfly has touched nobody

### Requirement: The butterfly sits down on each drawn student
The butterfly SHALL sit down on the shoulder of each drawn student, in the drawn order. The statue SHALL wobble and say "Hì hì!", and the student SHALL at once get a sign with the name, which stays until the end; with two or three drawn also with the place in the order. At the end all others SHALL be paler. The last story text SHALL name the drawn students.

Source: REQ-060, MAP-01, REQ-043

#### Scenario: Three of sixty in the game of statues
- **GIVEN** 60 students, a turn size of 3 and any turn length
- **WHEN** the butterfly sits down
- **THEN** it does so three times, on the students of the result in their order, and at the end these three have signs and nobody else has one

#### Scenario: Any student can be the one who giggles
- **GIVEN** 1, 2, 4, 5 or 12 students and any of them drawn
- **WHEN** the turn has ended
- **THEN** the butterfly sits on this student, who alone has a sign

#### Scenario: Signs of the statues on many screens
- **GIVEN** 35 students, also with equal or very long names, and a viewport of 320 x 640, 568 x 320, 1280 x 720 or 1920 x 1080 px
- **WHEN** the turn has ended
- **THEN** each sign lies inside the picture with a name that fits, and nothing covers a name

### Requirement: Nobody is blamed
No text of the game SHALL give a reason that lies with a student, say that somebody was caught, was too slow, moved or lost, or say anything about a single student besides the invitation.

Source: DEC-002, MAP-01

#### Scenario: Friendly texts of the statues
- **WHEN** the texts of whole turns with 1 to 60 students are read
- **THEN** they speak of the class, the signals and the butterfly, and only the last one names students

### Requirement: The game of statues tells nothing early
Until the butterfly leaves for the drawn student, nothing MUST tell who of the four is drawn: not start, speed, way, pose, place or size, nor how often, how long or in which order the light is on somebody, nor story texts or sounds. Seen before that, each of the four SHALL have the same chance, also the one in the light.

Source: MAP-01

#### Scenario: Same turn with another result in the game of statues
- **GIVEN** turns with 2, 3, 4, 12 or 35 students and the same dice, that differ only in which of the same four is drawn
- **WHEN** their pictures, sounds and texts are compared
- **THEN** they are equal until the butterfly leaves for the first drawn student

#### Scenario: Before the four are known
- **GIVEN** turns with the same dice and any two results
- **WHEN** their pictures are compared
- **THEN** they are equal until the second go

#### Scenario: No pattern to learn from the statues
- **GIVEN** many turns with any turn size
- **WHEN** the drawn student is compared with who is in the light last, first, longest or most often, who was nearest to the line or farthest from it at the first stop, who walked farthest, and with each place of the four
- **THEN** each guess is right about as often as chance among the four says

### Requirement: Length of the game of statues
A turn with the statues SHALL last as long as the setting, however many students are drawn.

Source: REQ-096, GAP-06

#### Scenario: Each setting in the game of statues
- **WHEN** a turn runs with 8, 15 or 20 seconds and one to three students
- **THEN** it lasts 8, 15 or 20 seconds

### Requirement: The game of statues can be heard and felt
With sound on, a short sound SHALL come with the first go, which has no story text, and each time the light has moved on to somebody, and a giggle each time the butterfly sits down. With the last one the picture SHALL light up, as strongly as the settings allow.

Source: REQ-088, REQ-095

#### Scenario: Sounds of the statues
- **GIVEN** a turn with 35 students
- **WHEN** it runs
- **THEN** there are these sounds and no other ones besides those of the story texts and the result

### Requirement: The game of statues does not flash
The game of statues MUST NOT flash more than three times a second on more than a quarter of any 10 degree field of view (WCAG 2.3.1). This SHALL hold for wide system fonts, too.

Source: DEC-011, REQ-095

#### Scenario: Whole turns of the game of statues
- **GIVEN** 3, 4, 8, 12, 35 or 60 students, turns of 8, 15 and 20 seconds, on 16:9 and 4:3 screens, in both themes and with 100 or 150% text
- **WHEN** a turn with the strongest effects is measured
- **THEN** the largest share stays below a quarter

#### Scenario: Still pictures of the game of statues
- **GIVEN** reduced motion is on
- **WHEN** a turn runs
- **THEN** each story text has one picture of its own that shows what it speaks of: the class at the start, the signals wait, stop, go and stop, the first giggle when several are drawn, and the signs
