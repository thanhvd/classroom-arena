# Spec Delta

## ADDED Requirements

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

### Requirement: One card for all picked students
A turn SHALL have one card, however many students were picked. With two or three students the result SHALL say before and after the choice that the card is for all of them.

Source: REQ-075, REQ-076

#### Scenario: One, two and three students
- **WHEN** a result with one, two or three students offers cards
- **THEN** the text beside them speaks of one student, of both, or of all three, and still does after the choice

### Requirement: Remember the last card
Recording a turn SHALL store the title of the chosen card as last card of each student who is recorded, in one step with the call. Nothing else SHALL store it. Without a chosen card, the last card SHALL stay as it was.

Source: REQ-076, REQ-071, REQ-072

#### Scenario: Record, or record and go on
- **GIVEN** a result with three students and a chosen card
- **WHEN** the teacher records the turn, or records it and goes on
- **THEN** each of the three has this last card, nobody else has, and it is still there after a reload

#### Scenario: Recorded without a choice
- **GIVEN** the picked student has a last card from an earlier turn
- **WHEN** the teacher records a turn in which no card was chosen
- **THEN** the student has one call more and the same last card

#### Scenario: Closed without recording
- **GIVEN** a card has been chosen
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

### Requirement: A card is never shown as given before it is stored
Until the turn is recorded, the result SHALL say that the card is saved only with the turn. Afterwards the message SHALL name the card only together with the students for whom it was recorded.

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

## MODIFIED Requirements

### Requirement: The result fits every supported screen
Names, cards and controls of the result SHALL lie inside the viewport width from 320 px, and SHALL be reachable by scrolling on a low screen. Long names SHALL stay fully visible. At 1280 px and more a name SHALL have a text size of at least 48 px.

Source: DEC-011, GAP-03

#### Scenario: Small screens
- **GIVEN** three picked students with very long names, and a viewport of 320 x 640 or 568 x 320 px
- **WHEN** the result opens
- **THEN** no name, card or control is cut off, and each control can be reached

#### Scenario: Projector
- **GIVEN** one, two or three picked students with names of 35 letters, cards, and a viewport of 1280 x 720 px or a wider one such as 1536 x 730 px
- **WHEN** the result opens, and when a card has been chosen
- **THEN** heading, names, cards and controls are all visible without scrolling

#### Scenario: Small screens after a choice
- **GIVEN** the same result
- **WHEN** a card has been chosen
- **THEN** no title or text of the three cards is cut off, and each control can be reached
