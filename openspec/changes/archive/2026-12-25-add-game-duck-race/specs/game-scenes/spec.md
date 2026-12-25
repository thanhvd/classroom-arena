# Spec Delta

## ADDED Requirements

### Requirement: Duck race with every student
In the duck race every student who can be called SHALL be a duck with the roll number in the color of the student, in a lane that follows the name list. The ducks SHALL swim to the right along a river to a finish line. Until the first finish every duck SHALL be in the picture.

Source: REQ-069, GAP-04

#### Scenario: Before the start
- **GIVEN** 1, 2, 3, 12, 35 or 60 students can be called
- **WHEN** the race is shown before the start, on any supported screen
- **THEN** there is one duck for each of them, and no duck covers the number of another

#### Scenario: During the race
- **WHEN** a race runs
- **THEN** every duck stays inside the picture until the first finish, and none swims backwards

### Requirement: The first ducks are the picked students
The ducks of the drawn students SHALL cross the line first, in the order in which they were drawn, one after the other. No other duck SHALL reach the line.

Source: REQ-069, MAP-01, REQ-043

#### Scenario: Any duck can win
- **GIVEN** 1, 2, 3 or 12 students and any of them drawn
- **WHEN** the race has ended
- **THEN** this student has crossed the line, and nobody else

#### Scenario: Three of sixty in the duck race
- **GIVEN** 60 students, a turn size of 3 and any turn length
- **WHEN** the race has ended
- **THEN** the three drawn students have finished in the order of the result

### Requirement: Signs with the names of the first ducks
Each duck that has finished SHALL become large and show the short name of the student on a sign, in the order of the finish. Nothing SHALL cover the name. At 1280 x 720 px it SHALL be at least 48 px high at the end, unless it is too long for that. In the last picture there SHALL be no other ducks.

Source: REQ-069, GAP-01, DEC-011

#### Scenario: Signs on many screens
- **GIVEN** 35 students, also with equal or very long names, and a viewport of 320 x 640, 568 x 320, 1280 x 720 or 1920 x 1080 px
- **WHEN** the race has ended
- **THEN** the picked students and nobody else are shown with number and name inside the picture

#### Scenario: The next duck arrives
- **GIVEN** three students are drawn and the first of them has a sign
- **WHEN** the next duck swims to its place
- **THEN** it covers no name

### Requirement: Rocks and whirlpools
On the way there SHALL be rocks, which stop a duck, and whirlpools, which turn one around. Which duck is held SHALL be left to chance. The other ducks SHALL swim around them as far as there is room.

Source: REQ-069

#### Scenario: Held ducks
- **GIVEN** a race with 1, 3, 12 or 35 students
- **WHEN** a duck meets a rock or a whirlpool
- **THEN** it stands nearly still on the water for a moment and then swims on

### Requirement: Late comeback with a blue flame
Shortly before the finish, ducks that gain quickly SHALL have a blue flame, whoever they are. At least one duck SHALL come from far behind with a flame, and the story SHALL say so.

Source: REQ-069

#### Scenario: Flames in every class
- **GIVEN** 1 to 60 students and any turn length
- **WHEN** the story speaks of the flames
- **THEN** at least one duck has one

### Requirement: Speech bubbles of the ducks
When a rock or a whirlpool holds a duck, and when the flames begin, a short speech bubble SHALL appear above a duck: the one that is held, or the one that comes from furthest behind. Whether this duck will win MUST NOT matter. There SHALL be at most one bubble at a time, and it SHALL stand still.

Source: REQ-069, MAP-01

#### Scenario: Whose bubble it is
- **GIVEN** races with 2, 3, 12 or 35 students and one to three of them drawn
- **WHEN** a duck is held or the flames begin
- **THEN** the bubble is above that duck, for winners and others alike

### Requirement: The duck race stays open
Until one second before the first finish the duck in front SHALL win no more often than chance gives among those who can still reach the line. This SHALL hold for small classes, too.

Source: MAP-01, REQ-069

#### Scenario: Leader before the finish
- **GIVEN** many races with 2, 3, 12, 35 or 60 students
- **WHEN** 3, 2 or 1 seconds are left before the first finish
- **THEN** the leader wins no more often than chance

#### Scenario: Before the last sprint
- **GIVEN** many races with 12 students
- **WHEN** the places and held ducks before the last sprint are counted
- **THEN** those who will win are neither further ahead nor held more or less often than others

### Requirement: The duck race marks nobody
Before a duck has finished, picture, story texts and sounds MUST NOT mark it as a winner.

Source: MAP-01

#### Scenario: Ducks look alike
- **GIVEN** a race that nobody has finished yet
- **WHEN** any picture of it is shown
- **THEN** all ducks have the same size, shape and wake, nothing else is drawn at one of them except the speech bubble, and a flame depends only on how fast its duck gains

#### Scenario: Other students drawn
- **GIVEN** the same race with other drawn students
- **WHEN** both are compared before the finish
- **THEN** places, sounds and story texts are equal, and only who swims where differs

### Requirement: List of the first three ducks
From shortly after the start the duck race SHALL list the first three with number and short name, the leader first. The list SHALL change at most every 0.4 seconds, except that a finish shows at once. It MUST NOT cover a lane.

Source: REQ-069

#### Scenario: Order of the first three
- **GIVEN** 35 students
- **WHEN** a race runs
- **THEN** the list names the three ducks that are in front

### Requirement: Length of the duck race
A turn with the duck race SHALL last as long as the setting. With 8 seconds it SHALL last one second more for each student after the first.

Source: REQ-096, GAP-06

#### Scenario: Each setting
- **WHEN** a turn runs with 8, 15 or 20 seconds and three students
- **THEN** it lasts 10, 15 or 20 seconds

### Requirement: The duck race can be heard and felt
With sound on, the start, each held duck and the flames SHALL be heard. At each finish the picture SHALL light up and shake, as strongly as the settings allow.

Source: REQ-088, REQ-094, REQ-095

#### Scenario: Three finishes in the duck race
- **GIVEN** three students are drawn
- **WHEN** each of their ducks crosses the line
- **THEN** the picture lights up and shakes in that moment

### Requirement: The duck race does not flash
The duck race MUST NOT flash more than three times a second on more than a quarter of any 10 degree field of view (WCAG 2.3.1). This SHALL hold for wide system fonts, too. Therefore names SHALL be fainter on ducks that cross the picture quickly, and not longer than a duck. In the still pictures of reduced motion they SHALL be clear.

Source: DEC-011, REQ-095

#### Scenario: Whole duck races
- **GIVEN** 3, 4, 8, 12, 35, 45 or 60 students, on 16:9 and 4:3 screens, in both themes and with 100 or 150% text
- **WHEN** a turn with the strongest effects is measured
- **THEN** the largest share stays below a quarter

#### Scenario: Still pictures of the duck race
- **GIVEN** reduced motion is on
- **WHEN** a turn runs
- **THEN** each story text has one picture of its own with clear numbers and names, and the last one shows the picked students
