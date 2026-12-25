# Spec Delta

## ADDED Requirements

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
