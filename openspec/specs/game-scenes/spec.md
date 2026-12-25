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

### Requirement: Crew vote with the whole class
Before the start the crew vote SHALL show every student who can be called as a figure with the roll number in the color of the student, beside three robots. Up to 12 students SHALL have their short names. No candidate SHALL be shown yet.

Source: REQ-061, GAP-01, GAP-04

#### Scenario: Before the start of the crew vote
- **GIVEN** 1, 2, 3, 12, 35 or 60 students can be called
- **WHEN** the ship is shown before the start, on any supported screen
- **THEN** there is one figure for each of them, none covers another one or a name, and there are no cards and no votes

### Requirement: Candidates come out of the class
A light SHALL wander through the class and find the candidates one after the other. Four candidates SHALL be found when one or two students are drawn, and five when three are drawn. In a smaller class all students SHALL be candidates. Every student SHALL have the same chance to become one.

Source: REQ-061, REQ-062, MAP-01

#### Scenario: Number of candidates
- **GIVEN** 1 to 60 students and a turn size of 1, 2 or 3
- **WHEN** the candidates have been found
- **THEN** there are 4, 4 or 5 different ones, or as many as the class has

#### Scenario: The light finds a candidate
- **GIVEN** a class with 12 students or more, and any turn length and turn size
- **WHEN** the light wanders
- **THEN** it also passes students who do not become candidates, and each candidate stays lit from then on

#### Scenario: Same chance for everybody
- **GIVEN** many turns with 6, 12 or 35 students
- **WHEN** the candidates are counted
- **THEN** each student has been a candidate about equally often, and the one who is drawn was found first, last or in between equally often

### Requirement: Cards of the candidates
Each candidate SHALL have a card with roll number, full name, number of votes and a friendly line. The cards SHALL stay in the same order. Nothing SHALL cover a text on them.

Source: REQ-061, GAP-01, DEC-011

#### Scenario: Cards on many screens
- **GIVEN** 1, 3, 12 or 35 students, also with very long names, and any supported screen from 320 px width, with 100 or 150% text
- **WHEN** any picture between the arrival of the cards and the end of the vote is shown
- **THEN** all texts lie inside their card and none touches another one or a star

### Requirement: Friendly lines
The lines SHALL be about harmless things that fit every student, and MUST NOT speak about looks, ability, behavior, family, gender or popularity. They SHALL be given out by chance, and never twice in one turn. No text SHALL accuse somebody or say who has voted, except that robots have.

Source: REQ-061, DEC-002

#### Scenario: Lines of a turn
- **GIVEN** a turn with five candidates
- **WHEN** the cards are shown
- **THEN** they have five different lines

#### Scenario: A line tells nothing
- **GIVEN** many turns
- **WHEN** the lines of the drawn students are counted
- **THEN** each line has belonged to a drawn student as often as chance allows

### Requirement: Live votes
Votes SHALL fly as stars from a robot to a card. A vote SHALL count when it arrives. The number on a card SHALL be the sum of its votes and SHALL only go up, and the card SHALL fill in proportion at the same moment. The one candidate with the most votes SHALL have a bright frame; when several have the most, nobody SHALL have it.

Source: REQ-061

#### Scenario: A vote arrives
- **GIVEN** a star is on its way to a card
- **WHEN** it reaches the card
- **THEN** the number on this card goes up by one and the card fills by one vote, and no other card changes with it

#### Scenario: The text about the votes
- **WHEN** the first vote arrives
- **THEN** the story text says that votes are flying to the cards

### Requirement: Double votes change the lead
Late in the vote a star marked "×2" SHALL count as two votes. With two or more candidates it SHALL always go to somebody who does not lead, and give the lead to this one. What double votes have brought SHALL have a color of its own on the card, parted by a thin line, and SHALL stay beside it as a number.

Source: REQ-061

#### Scenario: The lead changes
- **GIVEN** a turn with 2 to 60 students
- **WHEN** the first double vote arrives
- **THEN** another candidate than before has the most votes, "+2" stands beside the card, and the story text says that the lead has changed

#### Scenario: One student alone in the vote
- **GIVEN** one student can be called
- **WHEN** a turn runs
- **THEN** this student gets all votes, and no text speaks of a change

### Requirement: The last double votes decide
Before the last double votes fly, all candidates SHALL be within one vote of each other. The last double votes SHALL go to the drawn students, so that these have more votes than all others, in the order in which they were drawn, without equal numbers among them. The final numbers SHALL stand for at least 0.35 seconds before the cards fade.

Source: REQ-061, MAP-01, REQ-043

#### Scenario: Before the last double votes
- **GIVEN** a turn with 2 to 60 students
- **WHEN** the story text asks where the last double votes will go
- **THEN** the leader has one vote more than each of the others

#### Scenario: Three are elected
- **GIVEN** three students are drawn
- **WHEN** the last vote has arrived
- **THEN** the first of them has the most votes, then the second, then the third, and all others have fewer

#### Scenario: The final numbers can be seen
- **GIVEN** a turn of 8 seconds with 1, 2 or 3 drawn
- **WHEN** the last vote has arrived
- **THEN** all cards stay fully visible with their final numbers for at least 0.35 seconds

### Requirement: Signs of the elected
At the end each drawn student SHALL have a sign with number and short name, from top to bottom in the order in which they were drawn, and the number of votes beside it. With two or three it SHALL also have the place in this order. Nothing SHALL cover the name. At 1280 x 720 px it SHALL be at least 48 px high, unless it is too long for that. The last story text SHALL name them.

Source: REQ-061, MAP-01, REQ-043, GAP-01, DEC-011

#### Scenario: Any student can be elected
- **GIVEN** 1, 2, 3, 4, 5 or 12 students and any of them drawn
- **WHEN** the turn has ended
- **THEN** this student has a sign, and nobody else is in the picture

#### Scenario: Three of sixty in the crew vote
- **GIVEN** 60 students, a turn size of 3 and any turn length
- **WHEN** the turn has ended
- **THEN** the signs have the three drawn students in the order of the result

#### Scenario: Signs of the crew vote on many screens
- **GIVEN** 35 students, also with equal or very long names, and a viewport of 320 x 640, 568 x 320, 1280 x 720 or 1920 x 1080 px
- **WHEN** the turn has ended
- **THEN** each sign lies inside the picture with a name that fits

### Requirement: The crew vote tells nothing early
Until the last double votes fly, nothing MUST tell who is drawn: not the votes, the lead, how far the cards are filled, the place of the card, look, line, robot, order of drawing, story texts or sounds. Whoever leads before the first double vote, after it, or at any earlier moment SHALL be drawn as often as every other candidate, not more and not less.

Source: MAP-01

#### Scenario: Cards look alike
- **WHEN** any picture before the last double votes fly is shown
- **THEN** all cards have the same size, shape and letters, apart from their texts, their votes and the frame of the leader, and nothing else is drawn at one of them

#### Scenario: Same turn with another result
- **GIVEN** turns with 2, 4 or 5 candidates that differ only in who is drawn
- **WHEN** their pictures before the last double votes fly are compared
- **THEN** they are equal, also in the length of each bar, apart from the names and numbers of the students

#### Scenario: The leader has no advantage
- **GIVEN** many turns with 2, 3, 4 or 5 candidates and any turn size
- **WHEN** the leader early in the vote, before the first double vote, after it and before the last ones is compared with the result, and also whoever is last early in the vote
- **THEN** each of them is drawn about as often as chance among the candidates says

#### Scenario: Waiting double votes
- **WHEN** the last double votes are shown but have not left yet
- **THEN** all of them are at one place

### Requirement: Length of the crew vote
A turn with the crew vote SHALL last as long as the setting, however many students are drawn.

Source: REQ-096, GAP-06

#### Scenario: Each setting in the crew vote
- **WHEN** a turn runs with 8, 15 or 20 seconds and one to three students
- **THEN** it lasts 8, 15 or 20 seconds

### Requirement: The crew vote can be heard and felt
With sound on, each found candidate and the arrival of votes SHALL be heard, double votes with a deeper sound. With the first and the last arrival of double votes the picture SHALL light up and shake, as strongly as the settings allow.

Source: REQ-088, REQ-094, REQ-095

#### Scenario: Sounds of the crew vote
- **GIVEN** a turn with 35 students
- **WHEN** it runs
- **THEN** a short sound comes with each candidate and each usual vote, unless a sound came less than 0.15 seconds before, and a deeper one whenever double votes arrive

### Requirement: The crew vote does not flash
The crew vote MUST NOT flash more than three times a second on more than a quarter of any 10 degree field of view (WCAG 2.3.1). This SHALL hold for wide system fonts, too.

Source: DEC-011, REQ-095

#### Scenario: Whole turns of the crew vote
- **GIVEN** 3, 4, 8, 12, 35 or 60 students, turns of 8, 15 and 20 seconds, on 16:9 and 4:3 screens, in both themes and with 100 or 150% text
- **WHEN** a turn with the strongest effects is measured
- **THEN** the largest share stays below a quarter

#### Scenario: Still pictures of the crew vote
- **GIVEN** reduced motion is on
- **WHEN** a turn runs
- **THEN** each story text has one picture of its own that shows what it speaks of: class, candidates without votes, votes, the changed lead, the narrow score before the last votes, and the elected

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

### Requirement: The class beside the closed pack
Before the start the card pack game SHALL show a closed pack with one star, and beside or below it the roll number of every student who can be called, in the color of the student and in the order of the list. Up to 12 students SHALL also have their short name below the number.

Source: REQ-059, GAP-01, GAP-04

#### Scenario: Before the start of the card pack game
- **GIVEN** 1, 2, 3, 12, 13, 35 or 60 students can be called
- **WHEN** the game is shown before the start, on any supported screen
- **THEN** each of them has one number inside the picture, none touches another one or the pack, all are equally strong, and there is no clue

### Requirement: Three levels of the pack
After the start the pack SHALL reach two and then three stars, each level with its own word, and then open with a ring of small stars. The levels SHALL be the same in every turn, whoever is drawn, and SHALL NOT be shown any more once the pack is open. No text SHALL connect a level with a student, or speak of money, luck or buying.

Source: REQ-059, DEC-002

#### Scenario: Levels of the pack
- **GIVEN** any number of students, any turn size and any turn length
- **WHEN** a turn runs
- **THEN** the pack has one, two and three stars in this order, it can be told without colors which level it has, and after it has opened neither stars nor words of a level are in the picture

### Requirement: One card for each drawn student
When the pack opens, one card for each drawn student SHALL appear, one below the other in the drawn order, with three closed clues. With two or three cards each SHALL have its place in the order on it. All cards SHALL be equally large and look alike.

Source: REQ-059, REQ-043

#### Scenario: Cards on many screens
- **GIVEN** 1 to 3 drawn of 35 or 60 students, also with equal or very long names, any supported screen from 320 px width and 100 or 150% text
- **WHEN** clues and names are shown
- **THEN** each card lies inside the picture, every text lies inside its field, no text covers another one, and nothing covers the numbers of the class

### Requirement: Clue of the roll number
The first clue SHALL say whether the roll number is odd or even. With more than 8 students it SHALL also name a range: the students who can be called are divided into two halves by their numbers, and the range goes from the lowest to the highest number of the half to which the student belongs.

Source: REQ-059

#### Scenario: Numbers with gaps
- **GIVEN** the students with the numbers 2, 3, 5, 8, 13, 21, 22, 30, 34 and 35 can be called
- **WHEN** the student with number 21 is drawn
- **THEN** the clue is "Số lẻ, từ 21 đến 35", and it fits the numbers 21 and 35

### Requirement: Clue of the family name
The second clue SHALL be the first word of the full name, in capital letters, so that two students with the same family name have equal clues however it was typed. For a student whose name has one word it SHALL say that the list has no family name. If this is so for all students who can be called, the clue SHALL be the number of letters of the name instead.

Source: REQ-059

#### Scenario: Names without a family name
- **GIVEN** the students "An", "Nguyễn Văn An" and "nguyễn thị bình"
- **WHEN** their second clues are compared
- **THEN** they are "Không ghi họ", "NGUYỄN" and "NGUYỄN"

#### Scenario: A class with given names only
- **GIVEN** the students "An", "Bình" and "Đạt"
- **WHEN** their second clues are compared
- **THEN** they are "2 chữ cái", "4 chữ cái" and "3 chữ cái"

### Requirement: Clue of the first letter
The third clue SHALL be the first letter of the given name, which is the last word of the name. A number or a single letter from A to H after the name, which tells equal names apart, SHALL NOT count as given name, but a single letter after "Văn" or "Thị" SHALL. Ă, Â, Đ, Ê, Ô, Ơ and Ư SHALL be letters of their own; tones SHALL NOT count.

Source: REQ-059

#### Scenario: Vietnamese letters
- **GIVEN** names that end in "Ánh", "Ân", "Ẩn", "Đạt", "Dũng", "Ý", "An 2" and "An B", and the names "Nguyễn Văn A" and "Trần Thị B", composed or decomposed
- **WHEN** their third clues are read
- **THEN** they are A, Â, Â, Đ, D, Y, A and A, and A and B

### Requirement: Counts that are true
Each open clue SHALL show how many of the students who can be called in this turn fit this clue and all clues before it on the same card. This number SHALL never be higher than the one before and never be 0. Two cards with equal clues SHALL show equal numbers.

Source: REQ-059, DEF-010

#### Scenario: Counts of whole classes
- **GIVEN** classes of 1 to 60 students, also with gaps in the numbers, equal names, names of one word and only one family name
- **WHEN** any of the students is drawn
- **THEN** each number equals the students that somebody counts by hand from the clues in the picture

### Requirement: The class can see who still fits
After each clue all numbers that fit no card any more SHALL become paler, before the count is shown, and stay so. The others SHALL keep their full strength. Until the last name is shown, a line of text SHALL explain it. No number SHALL move or change its size.

Source: REQ-059, DEC-011

#### Scenario: Strong and pale numbers
- **GIVEN** 1, 4, 12, 35 or 60 students and 1 to 3 drawn ones
- **WHEN** the count of a clue is shown
- **THEN** exactly the students who fit at least one card are strong, and with one card their number is the count

#### Scenario: Others who fit when the names are shown
- **GIVEN** a card whose clues fit three students
- **WHEN** the last name is shown and the other two become paler
- **THEN** the line that explains strong numbers is gone

### Requirement: Guessing before the names
After the third clue every card SHALL show "???" large with its clues below. Then the cards SHALL turn over one after the other in the drawn order and show roll number and full name, the last two words largest. The number of the student SHALL get a ring in the class. At the end all others SHALL be paler, and the last story text SHALL name the drawn students.

Source: REQ-059, MAP-01, REQ-043

#### Scenario: Three of sixty in the card pack
- **GIVEN** 60 students, a turn size of 3 and any turn length
- **WHEN** the names are shown
- **THEN** they are the students of the result in their order, one after the other, and each fits the clues of the card

#### Scenario: Any student can be on the card
- **GIVEN** 1, 2, 4 or 12 students and any of them drawn
- **WHEN** the turn has ended
- **THEN** the card shows this student, who alone has a ring

### Requirement: Honest texts of the card pack
The story texts SHALL say how many students are left when there is one card. When only one is left, or one for each of several cards, they SHALL say so, invite the class to check the next clue and to call the name, and SHALL NOT ask who it is. The texts SHALL NOT comment on a name, a family name or a letter.

Source: REQ-059, DEC-002

#### Scenario: One student is left early
- **GIVEN** a class in which the first or the second clue fits only one student, or a class of one student
- **WHEN** the turn goes on
- **THEN** the texts say that only one fits, and none of them says that somebody is still being looked for

#### Scenario: One student is left for each card
- **GIVEN** two or three cards, and a clue after which each of them fits only one student
- **WHEN** the turn goes on
- **THEN** the texts say so and invite the class to check; as long as only some cards are clear, they ask how many still fit

#### Scenario: The count stays the same
- **GIVEN** a clue that fits everybody who was left
- **WHEN** its count is shown
- **THEN** the text says that there are still as many

### Requirement: The card pack tells only what its clues say
Until a clue becomes visible, nothing MUST depend on the result. From then on pictures, sounds, texts and times MUST depend only on what the clues shown so far say, and not on who is drawn, until the next clue or a name becomes visible. A name MUST NOT have an effect before it is visible itself.

Source: MAP-01

#### Scenario: Two results with equal clues
- **GIVEN** two turns with the same students, turn size and length whose drawn students agree in the first one, two or three clues of every card
- **WHEN** their pictures, sounds and texts are compared
- **THEN** they are equal until the first clue in which they differ becomes visible, or until the first name if they agree in all of them

#### Scenario: Two results with different clues
- **GIVEN** two turns with the same students, turn size and length and any two results, also with 2 students
- **WHEN** their pictures, sounds and texts are compared
- **THEN** they are equal until the first clue becomes visible

### Requirement: Time to read the clues
A turn with the card pack SHALL last as long as the setting, however many students are drawn. From a clue to the next one, and from the third to the names, there SHALL be at least a second, more than for each level of the pack. Something SHALL change at least every 3 seconds. The last name SHALL stay for more than a second.

Source: REQ-096, GAP-06

#### Scenario: Each setting in the card pack game
- **WHEN** a turn runs with 8, 15 or 20 seconds and one to three students
- **THEN** it lasts 8, 15 or 20 seconds, and these distances are kept

### Requirement: The card pack can be heard and felt
With sound on, there SHALL be a sound when the pack opens and each time clues turn over. The picture SHALL shake and light up when the pack opens and light up with the last name, as strongly as the settings allow.

Source: REQ-088, REQ-095

#### Scenario: Sounds of the card pack
- **GIVEN** a turn with 35 students
- **WHEN** it runs
- **THEN** there are these sounds and no other ones besides those of the story texts and the result

### Requirement: The card pack does not flash
The card pack game MUST NOT flash more than three times a second on more than a quarter of any 10 degree field of view (WCAG 2.3.1). This SHALL hold for wide system fonts, too.

Source: DEC-011, REQ-095

#### Scenario: Whole turns of the card pack
- **GIVEN** 3, 4, 8, 12, 35 or 60 students, turns of 8, 15 and 20 seconds, on 16:9 and 4:3 screens, in both themes and with 100 or 150% text
- **WHEN** a turn with the strongest effects is measured
- **THEN** the largest share stays below a quarter

#### Scenario: Still pictures of the card pack
- **GIVEN** reduced motion is on
- **WHEN** a turn runs
- **THEN** each story text has one picture of its own that shows what it speaks of: the three levels, each clue with its count, the cards with "???", and each name

### Requirement: Every student is a signal
Before the start the satellite game SHALL show every student who can be called as a pillar on a radar disc, with the roll number in its head, in the color of the student and in the order of the list. No number SHALL be covered. A satellite, a cloud beside it, a log and a panel with a wave SHALL lie above the disc.

Source: REQ-063, GAP-04

#### Scenario: Before the start of the satellite game
- **GIVEN** 1, 2, 3, 12, 35, 59 or 60 students can be called
- **WHEN** the game is shown before the start, on any supported screen
- **THEN** there is one pillar for each of them inside the picture, nothing covers a number, and no head touches another one, the log or the panel

### Requirement: The beam goes round twice
After the start a beam SHALL go round the disc twice. As it passes, signals SHALL go out one after the other. After the first round at most ten SHALL be left, after the second four, or all if there are no more than four. Each number in story and log SHALL be the number of pillars in the picture at the moment when it appears.

Source: REQ-063

#### Scenario: Sixty signals
- **GIVEN** 60 students
- **WHEN** a turn runs
- **THEN** ten pillars stand after the first round and four after the second, and story and log say these numbers

#### Scenario: Signals go out with the beam
- **WHEN** a signal goes out
- **THEN** the front of the beam has just passed it

#### Scenario: Small class of signals
- **GIVEN** 1 to 4 students
- **WHEN** the beam has gone round twice
- **THEN** all their signals are left, and no text says that somebody is gone

### Requirement: Same chance to be left
The drawn students SHALL be among those who are left. Every student SHALL have the same chance to be there after the first and after the second round. Before a signal goes out nothing SHALL show it.

Source: REQ-063, MAP-01

#### Scenario: Each signal equally often
- **GIVEN** many turns with 5, 12 or 35 students
- **WHEN** those who are left after each round are counted
- **THEN** each student has been among them about equally often

### Requirement: Names of the few
When few are left, the picture SHALL come closer and each of them SHALL have the short name beside the pillar, large, at a place where nothing covers it. At 1280 x 720 px a name SHALL be at least 48 px high, unless it is too long for that.

Source: REQ-063, GAP-01, DEC-011

#### Scenario: Names on many screens in the satellite game
- **GIVEN** 1, 3, 4, 12 or 60 students, also with very long names, and any supported screen from 320 px width, with 100 or 150% text
- **WHEN** the satellite looks for the signal of somebody
- **THEN** all names, numbers and percentages lie inside the picture, none touches another one, and nothing covers them

### Requirement: The signal becomes clearer
The satellite SHALL point a ray at one of the few. Number and ring at this student SHALL show how clear the signal is, in percent and with the word "Rõ" (clear). The number in the panel SHALL be the same, and its wave SHALL be calmer the clearer the signal is. No text SHALL call the number a chance. The panel MUST NOT show anything as if it were measured at a student.

Source: REQ-063

#### Scenario: One value everywhere
- **WHEN** the satellite tunes in to a signal
- **THEN** the number rises, number, ring and panel agree in every picture, only this student has them, and at 100% the wave is calm

### Requirement: A cloud comes in between
In every turn the ray SHALL first be stopped at least once: at 80 to 98% a cloud SHALL drift between satellite and signal, and the signal SHALL be lost. The satellite SHALL then try again with any of the few. How often this happens SHALL vary where the time allows it. Texts SHALL put it down to the cloud and never to a student.

Source: REQ-063, DEC-002

#### Scenario: Shortly before the end
- **GIVEN** any number of students, turn size and turn length
- **WHEN** a turn runs
- **THEN** one to four times the cloud is between the satellite and the signal at 80 to 98%, the story says the same number, and it falls before the ray leaves

#### Scenario: Not always equally often
- **GIVEN** many turns with one drawn student and the same length
- **WHEN** the clouds are counted
- **THEN** there are one or two at 8 seconds, one to three at 15 seconds, and two to four at 20 seconds

#### Scenario: No long wait for a cloud
- **GIVEN** any turn length
- **WHEN** the satellite tunes in to a signal
- **THEN** the number rises for less than four seconds, never stands still for as long as 0.65 seconds, and the wave moves all the time

### Requirement: A clear signal is a greeting
When no cloud comes, the signal SHALL reach 100%. The satellite SHALL greet this student, who SHALL at once get a sign with the name that stays until the end, with two or three drawn also with the place in the order. The satellite SHALL greet all drawn students in the drawn order and nobody else. At the end all others SHALL be paler. The last story text SHALL name the drawn students.

Source: REQ-063, MAP-01, REQ-043

#### Scenario: Three of sixty in the satellite game
- **GIVEN** 60 students, a turn size of 3 and any turn length
- **WHEN** the turn has ended
- **THEN** 100% was reached three times, by the students of the result in their order, and these three have signs and nobody else has one

#### Scenario: The second and third signal can be followed
- **GIVEN** a turn size of 3 and 20 seconds
- **WHEN** the satellite goes on to the second and third drawn student
- **THEN** each of their signals rises for half a second or more

#### Scenario: Any student can be greeted
- **GIVEN** 1, 2, 4, 5 or 12 students and any of them drawn
- **WHEN** the turn has ended
- **THEN** the ray points at this student, who alone has a sign

### Requirement: Log of the satellite
A log SHALL add a line for each round, each try, each cloud and each greeting at the moment when it happens, and show the last four. Its words SHALL be everyday Vietnamese. It MUST NOT say anything that neither the picture nor the story shows.

Source: REQ-063

#### Scenario: Lines appear one by one
- **WHEN** a turn runs
- **THEN** each new line comes together with what it speaks of, the numbers of students in it are those at whom the ray points, and the lines lie inside their box

### Requirement: The satellite hunts nobody
No text of the game SHALL speak of hunting, targets, locking, suspects or attacks, or say anything about a single student besides the greeting and how clear the signal is.

Source: DEC-002, MAP-01

#### Scenario: Friendly texts of the satellite
- **WHEN** the texts of whole turns with 1 to 60 students are read
- **THEN** only the last story text names students, and no text contains such a word

### Requirement: The satellite game tells nothing early
Until the ray leaves for a drawn student without a cloud coming, nothing MUST tell who is drawn: not place, size or order, nor who was tried, how often, how long or up to how many percent, nor story texts, log or sounds. Seen before that, each of the few SHALL have the same chance, also the one the cloud has just hidden.

Source: MAP-01

#### Scenario: Same turn with another result in the satellite game
- **GIVEN** turns with 2, 3, 4, 12 or 35 students and the same dice, that differ only in which of the same four is drawn
- **WHEN** their pictures, sounds and texts are compared
- **THEN** they are equal until the ray leaves for the first drawn student

#### Scenario: No pattern to learn from the satellite
- **GIVEN** many turns with any turn size
- **WHEN** the first drawn student is compared with who was tried first, last, most often, never, or up to the highest percentage, and with each place
- **THEN** each guess is right about as often as chance among the few says

### Requirement: Length of the satellite game
A turn with the satellite SHALL last as long as the setting, however many students are drawn.

Source: REQ-096, GAP-06

#### Scenario: Each setting in the satellite game
- **WHEN** a turn runs with 8, 15 or 20 seconds and one to three students
- **THEN** it lasts 8, 15 or 20 seconds

### Requirement: The satellite game can be heard and felt
With sound on, a short sound SHALL come each time the ray has reached a signal in a try and for the first drawn student. With the last greeting the picture SHALL light up, as strongly as the settings allow.

Source: REQ-088, REQ-095

#### Scenario: Sounds of the satellite
- **GIVEN** a turn with 35 students
- **WHEN** it runs
- **THEN** there are these sounds and no other ones besides those of the story texts and the result

### Requirement: The satellite game does not flash
The satellite game MUST NOT flash more than three times a second on more than a quarter of any 10 degree field of view (WCAG 2.3.1). This SHALL hold for wide system fonts, too.

Source: DEC-011, REQ-095

#### Scenario: Whole turns of the satellite game
- **GIVEN** 3, 4, 8, 12, 35 or 60 students, turns of 8, 15 and 20 seconds, on 16:9 and 4:3 screens, in both themes and with 100 or 150% text
- **WHEN** a turn with the strongest effects is measured
- **THEN** the largest share stays below a quarter

#### Scenario: Still pictures of the satellite game
- **GIVEN** reduced motion is on
- **WHEN** a turn runs
- **THEN** each story text has one picture of its own that shows what it speaks of: all signals, those left after each round, each cloud with its percentage, the first greeting when several are drawn, and the signs

### Requirement: The place above the gate says little
The place in which a marble waits above the gate SHALL say little about its chance to be among the first three. Therefore the marbles SHALL jump out of the tray when the gate opens, for a moment also over each other, and the windmills SHALL turn either way. All marbles SHALL jump by the same rule, and none SHALL leave the tray at its top.

Source: MAP-01, REQ-056

#### Scenario: Many races from the same places
- **GIVEN** many races with 12, 35 or 60 students and 8, 15 or 20 seconds
- **WHEN** the places above the gate of the first, second and third marble are counted
- **THEN** no place has much more than 1.7 times its fair share, and no half of the tray, left, right, front or back, has more than about 60%, or in a class of 35 more than its share of the places

#### Scenario: Two at the finish at once
- **WHEN** two marbles reach the finish in the same moment
- **THEN** which one counts as the first does not depend on their places above the gate

### Requirement: The text before the stop gives no mark
The text that asks who it will be, before the wheel stops for the last time, SHALL come at a moment that is left to chance, while the wheel slows down. How far the wheel still turns then SHALL differ from turn to turn. With one student to pick, at least 1.9 seconds SHALL be left.

Source: MAP-01, REQ-066

#### Scenario: Guessing at the text
- **GIVEN** many turns with 12 students and 8, 15 or 20 seconds
- **WHEN** somebody always guesses the same number of sectors after the one that is at the pointer when the text comes
- **THEN** this is right in at most a quarter of the turns

### Requirement: Labels of the shrinking zone stay in the picture
The label "An toàn" MUST NOT be cut off at an edge of the picture.

Source: REQ-058

#### Scenario: A student at the lower edge
- **GIVEN** 5 to 60 students, wide, 4:3 and tall screens, and 100 or 150% text
- **WHEN** a turn runs
- **THEN** each label lies inside the picture, and near the lower edge it moves up
