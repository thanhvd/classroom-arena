# Spec Delta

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
