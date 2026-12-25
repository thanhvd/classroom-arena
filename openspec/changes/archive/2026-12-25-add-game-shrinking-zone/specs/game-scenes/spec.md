# Spec Delta

## ADDED Requirements

### Requirement: Shrinking zone with every student
In the shrinking zone every student who can be called SHALL be a figure with the roll number in the color of the student, on a map with four named places. Up to 12 students SHALL have their short names on the map. The figures SHALL run around on it.

Source: REQ-058, GAP-01, GAP-04

#### Scenario: Before the start of the shrinking zone
- **GIVEN** 1, 2, 3, 12, 35 or 60 students can be called
- **WHEN** the map is shown before the start, on any supported screen
- **THEN** there is one figure for each of them, no figure covers the number of another or the name of a place, and there is no zone yet

#### Scenario: Four places
- **WHEN** the map is shown
- **THEN** each quarter of it has one place with a drawing and its name

### Requirement: The zone shrinks and leaves students outside
A zone with a visible edge SHALL shrink in steps until four students are in it. Each student whom the edge passes SHALL be labeled "An toàn" from that moment on, and nobody else. With four or fewer students nobody SHALL be passed.

Source: REQ-058

#### Scenario: The edge passes a student
- **GIVEN** a turn with 5, 12, 35 or 60 students
- **WHEN** any picture before the last four is shown
- **THEN** all figures outside of the zone have the label, and none inside

#### Scenario: Zones lie inside each other
- **WHEN** the zone shrinks
- **THEN** no part of it lies outside of the zone before

### Requirement: Red zone with strawberries
On the way a red zone SHALL appear inside the zone, with falling strawberries. At least one student SHALL be in it when it appears. All who stand in it SHALL run out at once. Whom it meets SHALL be left to chance.

Source: REQ-058, DEC-002

#### Scenario: Strawberry rain
- **GIVEN** a turn with 1 to 60 students
- **WHEN** the red zone appears
- **THEN** somebody is in it, and those who stand there run out within half a second

### Requirement: The last four and their chances
When only four students are in the zone, the picture SHALL move closer, so that they stay in it and those outside leave it. Each of the four SHALL have the short name and a chance in percent, always clear. With fewer students this SHALL hold for all of them. A caption as large as the names SHALL say what the numbers mean, and nothing SHALL cover it.

Source: REQ-058, GAP-01, DEC-011

#### Scenario: Four are left
- **GIVEN** a turn with 2, 4, 12 or 60 students, also with long names, on any supported screen
- **WHEN** only the last ones are in the zone
- **THEN** each of them has a name and a number, and nothing covers these or the caption, except that the parcel passes over a name for a moment while it comes down

#### Scenario: One student has the zone alone
- **GIVEN** one student can be called
- **WHEN** a turn runs
- **THEN** this student has 100%

### Requirement: The chances are true
The chances SHALL be whole percents that add up to 100, and SHALL change about twice a second. Nobody SHALL have 0%, and only somebody who is alone 100%. Among turns that show the same number for a student, this student SHALL be drawn about as often as the number says. When two or three students are drawn, the number SHALL be the chance to be the first of them, and the caption SHALL say so.

Source: REQ-058, MAP-01

#### Scenario: The highest chance
- **GIVEN** many turns with 2, 3 or 4 students and any turn length
- **WHEN** the highest number is compared with the result, early and just before the parcel opens
- **THEN** the student with this number is drawn about as often as it says

#### Scenario: Nothing is impossible or certain
- **GIVEN** a turn with 2 to 60 students
- **WHEN** the chance of somebody is below half a percent
- **THEN** 1% is shown, and the highest number is lower by as much as this adds

#### Scenario: Three are drawn
- **GIVEN** three of 12 students are drawn
- **WHEN** the chances are shown
- **THEN** they add up to 100, and the caption says that they are for being called as number 1

### Requirement: A parcel ends the game
A parcel SHALL come down on a parachute into the middle of the zone. When it opens, a wind SHALL blow all students who are not drawn out of the zone, and these SHALL be labeled "An toàn", too.

Source: REQ-058, DEC-002

#### Scenario: Parcel and wind
- **GIVEN** the last four are in the zone
- **WHEN** the parcel has come down and opens
- **THEN** only the drawn students stay in the zone

### Requirement: Signs of those who stay
At the end each drawn student SHALL have a sign with number and short name, from top to bottom in the order in which they were drawn. With two or three it SHALL also have the place in this order. Nothing SHALL cover the name. At 1280 x 720 px it SHALL be at least 48 px high, unless it is too long for that.

Source: REQ-058, MAP-01, REQ-043, GAP-01, DEC-011

#### Scenario: Any student can stay
- **GIVEN** 1, 2, 3, 4, 5 or 12 students and any of them drawn
- **WHEN** the turn has ended
- **THEN** this student has a sign, and nobody else

#### Scenario: Three of sixty in the shrinking zone
- **GIVEN** 60 students, a turn size of 3 and any turn length
- **WHEN** the turn has ended
- **THEN** the signs have the three drawn students in the order of the result

#### Scenario: Signs of the shrinking zone on many screens
- **GIVEN** 35 students, also with equal or very long names, and a viewport of 320 x 640, 568 x 320, 1280 x 720 or 1920 x 1080 px
- **WHEN** the turn has ended
- **THEN** each sign lies inside the picture with a name that fits

### Requirement: The shrinking zone marks nobody
Among the last four nothing but the chances MUST tell who is drawn, from the start until the parcel opens: not the place in the zone, the distance from its middle, speed, look, order of drawing, red zone, story texts or sounds. The place of the last zone MUST NOT depend on who is drawn. Before only four are left, running and standing MAY show who leaves next.

Source: MAP-01

#### Scenario: Figures look alike
- **WHEN** any picture before the parcel opens is shown
- **THEN** all figures in the zone have the same size, shape and strength, names and numbers have one size and only depend on the speed in their strength, and nothing else is drawn at one of them

#### Scenario: Places tell nothing
- **GIVEN** many turns with 12 or 35 students
- **WHEN** those who will be the last four are compared at any moment before the others have left, and later around the parcel
- **THEN** the drawn one is nearest to the middle, furthest from it, fastest, running, or at any place around the parcel as often as each of the other three

#### Scenario: Another number of drawn students
- **GIVEN** the same turn with one, two or three drawn students
- **WHEN** the pictures before the parcel opens are compared
- **THEN** they are equal, apart from who is where and the caption

### Requirement: Length of the shrinking zone
A turn with the shrinking zone SHALL last as long as the setting, however many students are drawn.

Source: REQ-096, GAP-06

#### Scenario: Each setting in the shrinking zone
- **WHEN** a turn runs with 8, 15 or 20 seconds and one to three students
- **THEN** it lasts 8, 15 or 20 seconds

### Requirement: The shrinking zone can be heard and felt
With sound on, students who become safe and the landing of the parcel SHALL be heard. When the parcel opens, the picture SHALL light up and shake, as strongly as the settings allow.

Source: REQ-088, REQ-094, REQ-095

#### Scenario: Sounds of a turn
- **GIVEN** a turn with 35 students
- **WHEN** it runs
- **THEN** a short sound comes with each student who becomes safe, unless one came less than a quarter of a second before, and one when the parcel lands

### Requirement: The shrinking zone does not flash
The shrinking zone MUST NOT flash more than three times a second on more than a quarter of any 10 degree field of view (WCAG 2.3.1). This SHALL hold for wide system fonts, too. Therefore names and numbers SHALL be fainter on students who move quickly, by the same rule for all. In the still pictures of reduced motion they SHALL be clear.

Source: DEC-011, REQ-095

#### Scenario: Whole turns of the shrinking zone
- **GIVEN** 3, 4, 8, 12, 35 or 60 students, on 16:9 and 4:3 screens, in both themes and with 100 or 150% text
- **WHEN** a turn with the strongest effects is measured
- **THEN** the largest share stays below a quarter

#### Scenario: Still pictures of the shrinking zone
- **GIVEN** reduced motion is on
- **WHEN** a turn runs
- **THEN** each story text has one picture of its own that shows what it speaks of, with clear names and numbers, and the last one shows the picked students
