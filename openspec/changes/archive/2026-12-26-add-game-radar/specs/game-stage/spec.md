# Spec Delta

## ADDED Requirements

### Requirement: Nobody overlooks a game
At 1920 x 1080 px all cards of the lobby SHALL be in view without scrolling at 100% text. On every screen on which the end of the list lies below the edge, a hint at the lower edge SHALL say that there are more games below, also when no card is in view yet. It SHALL disappear at the end of the list and while a control of the lobby has the keyboard focus, and MUST NOT keep a click from what lies below it.

Source: REQ-001, DEC-011

#### Scenario: All games on a large screen
- **GIVEN** ten games are ready and a viewport of 1920 x 1080 px
- **WHEN** the lobby is shown
- **THEN** all ten cards are completely in view, and there is no hint

#### Scenario: More games below the edge
- **GIVEN** ten games are ready and a viewport of 1366 x 768, 1280 x 720, 1024 x 768 or 390 x 844 px, or of 568 x 320 px, 640 x 360 px with 150% text or 390 x 844 px with 200% text, on which no card is in view at first
- **WHEN** the lobby is shown
- **THEN** the hint is in view and nothing covers it
- **WHEN** the teacher scrolls to the end
- **THEN** the last card is completely in view, and the hint cannot be seen

#### Scenario: Cards and the hint
- **GIVEN** the hint is shown
- **WHEN** the teacher clicks on a card where the hint covers it, or goes through the toolbar or from card to card with the keyboard
- **THEN** the click opens the game, and with the keyboard the hint is hidden

#### Scenario: Behind the open settings
- **GIVEN** the end of the list is in view
- **WHEN** the settings are open
- **THEN** the page is as dark below the last card as beside it

## MODIFIED Requirements

### Requirement: Lobby lists the games that are ready
The lobby SHALL show one card for each game that can be played, each with a number, an icon, a tag, a title and a description. Games that are not ready MUST NOT be mentioned.

Source: REQ-001, MAP-02, DEC-002

#### Scenario: One game is ready
- **GIVEN** only the wheel can be played
- **WHEN** the lobby is shown
- **THEN** there is one card, for the wheel, and nothing about other games

#### Scenario: Two games are ready
- **GIVEN** the marble race and the wheel can be played
- **WHEN** the lobby is shown
- **THEN** there is a card for the marble race with number 1, one for the wheel with number 2, and nothing about other games

#### Scenario: Three games are ready
- **GIVEN** the marble race, the wheel and the duck race can be played
- **WHEN** the lobby is shown
- **THEN** their cards have the numbers 1, 2 and 3 in this order, and there is nothing about other games

#### Scenario: Four games are ready
- **GIVEN** the marble race, the shrinking zone, the wheel and the duck race can be played
- **WHEN** the lobby is shown
- **THEN** their cards have the numbers 1, 2, 3 and 4 in this order, and there is nothing about other games

#### Scenario: Five games are ready
- **GIVEN** the marble race, the shrinking zone, the crew vote, the wheel and the duck race can be played
- **WHEN** the lobby is shown
- **THEN** their cards have the numbers 1 to 5 in this order, and there is nothing about other games

#### Scenario: Six games are ready
- **GIVEN** the marble race, the shrinking zone, the crew vote, the claw machine, the wheel and the duck race can be played
- **WHEN** the lobby is shown
- **THEN** their cards have the numbers 1 to 6 in this order, and there is nothing about other games

#### Scenario: Seven games are ready
- **GIVEN** the marble race, the shrinking zone, the crew vote, the clock game, the claw machine, the wheel and the duck race can be played
- **WHEN** the lobby is shown
- **THEN** their cards have the numbers 1 to 7 in this order, and there is nothing about other games

#### Scenario: Eight games are ready
- **GIVEN** the marble race, the shrinking zone, the game of statues, the crew vote, the clock game, the claw machine, the wheel and the duck race can be played
- **WHEN** the lobby is shown
- **THEN** their cards have the numbers 1 to 8 in this order, and there is nothing about other games

#### Scenario: Nine games are ready
- **GIVEN** the marble race, the shrinking zone, the card pack, the game of statues, the crew vote, the clock game, the claw machine, the wheel and the duck race can be played
- **WHEN** the lobby is shown
- **THEN** their cards have the numbers 1 to 9 in this order, and there is nothing about other games

#### Scenario: Ten games are ready
- **GIVEN** the marble race, the shrinking zone, the card pack, the game of statues, the crew vote, the satellite game, the clock game, the claw machine, the wheel and the duck race can be played
- **WHEN** the lobby is shown
- **THEN** their cards have the numbers 1 to 10 in this order, and there is nothing about other games
