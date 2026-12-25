# game-scenes Specification Delta

## ADDED Requirements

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
