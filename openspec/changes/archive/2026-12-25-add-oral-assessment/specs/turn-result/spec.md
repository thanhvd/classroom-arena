# Spec Delta

## MODIFIED Requirements

### Requirement: Show who was picked
The result SHALL show the full name and roll number of each picked student in text large enough for the last row. A heading SHALL say how many students are asked to come: one, two or three. While a question is shown, the heading SHALL give its room to the question and stay for screen readers.

Source: REQ-070, GAP-01, Q-03

#### Scenario: One, two and three students
- **WHEN** a turn has picked one, two or three students
- **THEN** each is shown with full name and roll number, and the heading is the one for this number

#### Scenario: Fewer than the turn size
- **GIVEN** the turn size is 3 and two students are left
- **WHEN** a turn has finished
- **THEN** the result shows both, with the heading for two

#### Scenario: A question is drawn
- **WHEN** a question is shown in the result
- **THEN** names and roll numbers stay visible, and the dialog keeps its heading as its name

### Requirement: Close without recording
The teacher SHALL be able to close the result with a control or with Esc. The turn SHALL NOT be recorded, and the students can be picked again. Only points that were given, and the card stored with them, SHALL stay.

Source: REQ-073, REQ-100, DEC-004

#### Scenario: Close and Esc
- **GIVEN** no points were given
- **WHEN** the teacher closes the result, or presses Esc
- **THEN** the stage is ready for the next turn and the saved data is unchanged

#### Scenario: Points were given
- **GIVEN** the picked student has got points
- **WHEN** the teacher closes the result, or presses Esc
- **THEN** the points are kept, and number of calls and called list are unchanged

### Requirement: The result fits every supported screen
Names, cards and controls of the result SHALL lie inside the viewport width from 320 px, and SHALL be reachable by scrolling on a low screen. Long names SHALL stay fully visible. At 1280 px and more a name SHALL have a text size of at least 48 px, or 24 px while a question is shown.

Source: DEC-011, GAP-03

#### Scenario: Small screens
- **GIVEN** three picked students with very long names, and a viewport of 320 x 640 or 568 x 320 px
- **WHEN** the result opens
- **THEN** no name, card or control is cut off, and each control can be reached

#### Scenario: Projector
- **GIVEN** one, two or three picked students with names of 35 letters, cards, and a viewport of 1280 x 720 px or a wider one such as 1536 x 730 px
- **WHEN** the result opens, and when a card has been chosen
- **THEN** with the system font of Windows or macOS heading, names, cards and controls are all visible without scrolling

#### Scenario: Wide system font
- **GIVEN** the same result on a device whose system font is wider
- **WHEN** the result is higher than the screen
- **THEN** the controls stay in view while the rest scrolls

#### Scenario: Small screens after a choice
- **GIVEN** the same result
- **WHEN** a card has been chosen
- **THEN** no title or text of the three cards is cut off, and each control can be reached

#### Scenario: A question is shown
- **GIVEN** three picked students, and a viewport of 1280 x 720 px
- **WHEN** a question is drawn
- **THEN** the names get smaller to make room and are still shown in full

### Requirement: Choose one card
The picked students SHALL be able to have one card turned over. It SHALL be marked as chosen and show title and text. The other two SHALL turn over with it and be marked as missed. After that the choice is final for this turn. A choice SHALL NOT be needed to record the turn.

Source: REQ-075

#### Scenario: One is chosen
- **GIVEN** three face-down cards
- **WHEN** the teacher clicks the second one
- **THEN** it is marked as chosen, and the other two show their contents marked as missed

#### Scenario: Another click
- **GIVEN** a card has been chosen
- **WHEN** the teacher clicks another card, or the choice was a double click
- **THEN** nothing changes and the result stays open

#### Scenario: No choice
- **WHEN** the teacher records the turn without a card
- **THEN** the turn is recorded as usual

#### Scenario: While a question is shown
- **GIVEN** a question was drawn before a card was chosen
- **WHEN** the students choose a card
- **THEN** all three titles are shown with their marks, and the text of the chosen card stands above the cards

### Requirement: Remember the last card
Recording a turn, or giving points in it, SHALL store the title of the chosen card as last card of each student who is recorded or gets points, in one step with the call or the points. A card chosen after the points SHALL be stored at once. Nothing else SHALL store it. Without a chosen card, the last card SHALL stay as it was.

Source: REQ-076, REQ-071, REQ-072, DEC-004

#### Scenario: Record, or record and go on
- **GIVEN** a result with three students and a chosen card
- **WHEN** the teacher records the turn, or records it and goes on
- **THEN** each of the three has this last card, nobody else has, and it is still there after a reload

#### Scenario: Recorded without a choice
- **GIVEN** the picked student has a last card from an earlier turn
- **WHEN** the teacher records a turn in which no card was chosen
- **THEN** the student has one call more and the same last card

#### Scenario: Closed without recording
- **GIVEN** a card has been chosen, and no points were given
- **WHEN** the teacher closes the result, or presses Esc
- **THEN** the saved data is unchanged, and the next result offers three face-down cards

#### Scenario: Another window has saved first
- **GIVEN** a card has been chosen, and another window has given a different student a last card that this one has not noticed yet
- **WHEN** the teacher records the turn
- **THEN** both students have their last card

#### Scenario: Data from before cards existed
- **GIVEN** saved data without last cards, or with one that is not text
- **WHEN** the app opens
- **THEN** these students have no last card, and all other saved data is kept

#### Scenario: Points were given
- **GIVEN** a chosen card
- **WHEN** the teacher gives points and closes the result without recording
- **THEN** each student who got them has this last card, also after a reload

#### Scenario: Card is chosen after the points
- **GIVEN** the teacher has given points
- **WHEN** a card is chosen and the result is closed without recording
- **THEN** each student who got points has this last card

### Requirement: A card is never shown as given before it is stored
Until the card is stored, the result SHALL say that it is saved only with points or with the turn. It SHALL call the card saved only when it is in the storage of the device. After recording, the message SHALL name the card only together with the students for whom it was recorded.

Source: REQ-076, UNK-08

#### Scenario: Card is chosen
- **WHEN** a card has been turned over
- **THEN** the result says that it is saved when the turn is recorded

#### Scenario: One of three has gone
- **GIVEN** a chosen card, and one of the three students is no longer in the class
- **WHEN** the teacher records the turn
- **THEN** the message names the card with the other two only, and only they have it as last card

#### Scenario: Class is gone
- **GIVEN** a chosen card, and another window has deleted the class
- **WHEN** the teacher records the turn
- **THEN** the message says that nothing was recorded and does not name the card

#### Scenario: Storage is full
- **GIVEN** a chosen card, and the device refuses to save
- **WHEN** the teacher records the turn
- **THEN** the message says that this could not be saved and does not name the card

#### Scenario: Points were given
- **GIVEN** a chosen card
- **WHEN** points are given, and the device saves them or refuses to
- **THEN** the result says that the card is saved, or still says that it is not

#### Scenario: Card is refused after the points
- **GIVEN** points were saved without a card, and the device now refuses to save
- **WHEN** a card is chosen
- **THEN** the result calls the points saved, but not the card

## ADDED Requirements

### Requirement: Picked students with one name are told apart
When two picked students have the same name, every text that lists picked students SHALL add their roll numbers, in the result and in the message after closing or recording.

Source: REQ-015, REQ-071, REQ-086

#### Scenario: One of the two has gone
- **GIVEN** two students called Lê An are picked, and another window has removed the second one
- **WHEN** the teacher gives points and records the turn
- **THEN** result and message name number 1 as the one who got them and was recorded, and number 2 as left out
