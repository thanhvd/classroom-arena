# game-stage Delta Specification

## ADDED Requirements

### Requirement: The start button names its key
The start button SHALL name the Space key in small letters, except on devices whose main way to point is touch. Its accessible name SHALL stay that of the action alone, and the key SHALL be available to assistive technology as its shortcut.

Source: REQ-098, UI-008, DEC-002

#### Scenario: Computer
- **GIVEN** a device with a mouse
- **WHEN** the stage of any game is shown
- **THEN** the start button names the key, its accessible name is only "Bắt đầu", and Space is given as its shortcut

#### Scenario: Touch device
- **GIVEN** a device whose main way to point is touch
- **WHEN** the stage is shown
- **THEN** the start button does not name the key

#### Scenario: Little room
- **GIVEN** a viewport of 320 x 640 or 568 x 320 px, or text of 150%
- **WHEN** the stage is shown and a turn starts
- **THEN** the text and the key are completely inside the button, and the picture keeps its size

## MODIFIED Requirements

### Requirement: Turn length
The settings SHALL offer a turn length of 8, 15 or 20 seconds. The choice SHALL be saved and SHALL apply to every class and game. The default SHALL be 15. The length of a turn SHALL follow the choice, as closely as the requirements of the game say. At every length the story texts SHALL keep their order, and the last one SHALL come at least a second before the end, so that it can be read.

Source: REQ-096

#### Scenario: Each length
- **GIVEN** 8, 15 or 20 seconds is chosen
- **WHEN** a turn with the wheel runs
- **THEN** the result opens after that time

#### Scenario: Story texts at each length
- **GIVEN** any game, class size and turn size
- **WHEN** turns of 8, 15 and 20 seconds run
- **THEN** a longer choice gives a longer turn, the texts that they share come in the same order, and the last text comes at least a second before the end

#### Scenario: Data from before the setting existed
- **GIVEN** saved data without a turn length, or with one that is not allowed
- **WHEN** the app opens
- **THEN** the length is 15 seconds and all other saved data is kept
