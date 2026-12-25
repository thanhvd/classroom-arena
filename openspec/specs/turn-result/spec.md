# turn-result Specification

## Purpose

Tells the class who was picked and lets the teacher decide whether the turn is recorded and what comes next.

## Requirements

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

### Requirement: Record the turn
The teacher SHALL be able to record the turn with one action. Each picked student's number of calls SHALL rise by one, the student SHALL join the called list if no-repeat was on at the start of the turn, and the result SHALL close.

Source: REQ-071, REQ-045, Q-06

#### Scenario: No-repeat on
- **GIVEN** a result with two of 12 students, and no-repeat on
- **WHEN** the teacher records the turn
- **THEN** both are in the called list with one call more, the result is closed, a message says so, and 10 of 12 can be called

#### Scenario: No-repeat off
- **GIVEN** no-repeat was off when the turn started
- **WHEN** the teacher records the turn
- **THEN** the number of calls rises and the called list is unchanged

#### Scenario: Double click
- **WHEN** the teacher double-clicks the control
- **THEN** the turn is recorded once and no new turn starts

### Requirement: Record the turn and go on
The teacher SHALL be able to record the turn and start the next one with one action. It SHALL record exactly as the action without a next turn does.

Source: REQ-072, GAP-13

#### Scenario: Next turn
- **GIVEN** a result is open
- **WHEN** the teacher records the turn and goes on
- **THEN** the students are recorded once and the next turn runs, without them if no-repeat is on

#### Scenario: Until everybody has been called
- **GIVEN** three students can be called, and no-repeat is on
- **WHEN** the teacher goes on after each turn
- **THEN** each is picked once, and after the third no turn starts, a message says that everybody has been called, and the settings open on the class tab

#### Scenario: Nobody is left and the turn could not be saved
- **GIVEN** the result shows the last students who can be called, and the device refuses to save
- **WHEN** the teacher records the turn and goes on
- **THEN** one message says both that the change was not saved and that everybody has been called, and it stays long enough to read both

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

### Requirement: Recording survives a second window
When another window has saved newer data, the turn SHALL be recorded in that newer data, so that neither is lost. When another window has deleted the class, nothing SHALL be recorded and a message SHALL say so.

Source: REQ-071, REQ-101

#### Scenario: Another window has saved first
- **GIVEN** a result is open, and another window has saved a new class that this one has not noticed yet
- **WHEN** the teacher records the turn
- **THEN** the saved data has the new class and the recorded turn

#### Scenario: Class is gone
- **GIVEN** a result is open and another window has deleted the class
- **WHEN** the teacher records the turn, or records it and goes on
- **THEN** the result closes, a message says that the class was deleted, and no turn starts

#### Scenario: Class is deleted while the result is open
- **GIVEN** a result is open
- **WHEN** another window deletes the class and this one notices it
- **THEN** the result stays open for the class to see, and recording it says that nothing was recorded

#### Scenario: Storage is full
- **GIVEN** the device storage is full
- **WHEN** the teacher records the turn
- **THEN** the students count as called for this visit and a message says that this could not be saved

### Requirement: Only students of the class are recorded
A picked student who is no longer in the class when the turn is recorded SHALL NOT be recorded. A message SHALL name these students, and MUST NOT say that they were recorded. The others SHALL be recorded.

Source: REQ-071, REQ-101

#### Scenario: One of three has gone
- **GIVEN** a result with three students, and another window has corrected the name of one, which makes a new student
- **WHEN** the teacher records the turn
- **THEN** two have one call more, and the message names them as recorded and the third as not recorded

#### Scenario: Nobody is left
- **GIVEN** the only picked student was removed from the list during the turn
- **WHEN** the teacher records the turn
- **THEN** nothing is recorded, no unknown student joins the called list, and the message says so

### Requirement: The result uses up the designation
When the result opens, the designation the turn started with SHALL end, whether the turn is recorded or not. A choice made during the turn SHALL stay for the next one.

Source: REQ-028, Q-01

#### Scenario: Result is closed without recording
- **GIVEN** a turn with a designated student has finished
- **WHEN** the teacher closes the result
- **THEN** nobody is designated

### Requirement: The result reaches everybody
The result SHALL take the focus without putting it on a control, so that a key press meant for the game does not record or discard it. Screen readers SHALL read heading, names and roll numbers. Afterwards the focus SHALL be on the start button.

Source: REQ-099, DEF-013

#### Scenario: Screen reader
- **WHEN** the result opens
- **THEN** the focus is on the names, inside a dialog named by the heading

#### Scenario: After closing
- **WHEN** the result has been closed or recorded
- **THEN** the start button has the focus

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

### Requirement: Offer three hidden cards
When cards are on, the result SHALL offer three face-down cards with three different contents. Before a choice, nothing a teacher, student or screen reader can perceive SHALL tell what a card holds.

Source: REQ-074

#### Scenario: Result opens
- **GIVEN** cards are on
- **WHEN** a turn has finished
- **THEN** the result shows three face-down cards that differ only in their number

#### Scenario: Three different contents
- **WHEN** cards are dealt many times
- **THEN** no set holds the same card twice

### Requirement: The deal is fair
Each of the seven cards SHALL have the same chance to be in a set and to lie at each of the three places, whoever was picked.

Source: REQ-074, REQ-049

#### Scenario: Every possible deal
- **WHEN** every possible sequence of random numbers is used once
- **THEN** each card lies equally often at each place

### Requirement: Cards are agreements for the class
There SHALL be seven cards, each with a title and a short text that says what the students may do or ask for. A card MUST NOT change points, calls or who is picked, and its text MUST NOT say that the app does so.

Source: DEC-005, Q-07, DEC-002, DEF-002

#### Scenario: Card about points
- **WHEN** the card about points is turned over
- **THEN** its text says that the teacher decides about points, and names no number

#### Scenario: Card that lets somebody else answer
- **WHEN** a turn with this card is recorded
- **THEN** the picked student is recorded as in every other turn, and the text has said so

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

### Requirement: One card for all picked students
A turn SHALL have one card, however many students were picked. With two or three students the result SHALL say before and after the choice that the card is for all of them.

Source: REQ-075, REQ-076

#### Scenario: One, two and three students
- **WHEN** a result with one, two or three students offers cards
- **THEN** the text beside them speaks of one student, of both, or of all three, and still does after the choice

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

### Requirement: Cards can be turned off
The settings drawer SHALL have a switch for the cards. The choice SHALL be saved and SHALL apply to every class, from the next turn on. The default SHALL be on.

Source: REQ-077, Q-06

#### Scenario: Cards are off
- **GIVEN** the teacher has turned the cards off and reloaded the page
- **WHEN** a turn has finished
- **THEN** the result shows no cards and no text about them

#### Scenario: Turned off during a turn
- **GIVEN** a turn has started with cards on
- **WHEN** the teacher turns them off before it ends
- **THEN** this result still offers cards, and the next one does not

#### Scenario: Data from before the setting existed
- **GIVEN** saved data without this setting, or with a value that is not allowed
- **WHEN** the app opens
- **THEN** cards are on and all other saved data is kept

### Requirement: Cards work without mouse and sight
Cards SHALL be usable with the keyboard. A choice SHALL keep the focus on the chosen card, and screen readers SHALL announce its title and text without a further action. Chosen and missed cards SHALL be told apart by text, not only by color.

Source: REQ-075, REQ-099

#### Scenario: Keyboard
- **GIVEN** a result has just opened
- **WHEN** the teacher presses Tab and then Enter
- **THEN** the first card is chosen and has the focus, and the next Tab leads to the control that records the turn

#### Scenario: Screen reader
- **WHEN** a card has been chosen
- **THEN** a status area inside the dialog holds its title and text, and each card has its state in its name

### Requirement: Cards turn over calmly
Cards SHALL turn over once, without flashing. With reduced motion the contents SHALL appear without movement.

Source: REQ-095

#### Scenario: Reduced motion
- **GIVEN** the device asks for reduced motion
- **WHEN** a card is chosen
- **THEN** all three show their contents at once, without an animation

### Requirement: Picked students with one name are told apart
When two picked students have the same name, every text that lists picked students SHALL add their roll numbers, in the result and in the message after closing or recording.

Source: REQ-015, REQ-071, REQ-086

#### Scenario: One of the two has gone
- **GIVEN** two students called Lê An are picked, and another window has removed the second one
- **WHEN** the teacher gives points and records the turn
- **THEN** result and message name number 1 as the one who got them and was recorded, and number 2 as left out
