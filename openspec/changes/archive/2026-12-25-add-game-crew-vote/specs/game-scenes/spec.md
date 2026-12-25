# Spec Delta

## ADDED Requirements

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
