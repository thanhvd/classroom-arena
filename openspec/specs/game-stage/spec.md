# game-stage Specification

## Purpose

Gives every game the same frame: how it is opened and started, how a turn runs, ends or is canceled, and what the class can follow meanwhile.

## Requirements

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

### Requirement: A card opens the stage of its game
Choosing a card SHALL open the stage of that game with its number and title, the class, and how many students can be called. No turn SHALL start by itself.

Source: REQ-002, UI-006

#### Scenario: Open the wheel
- **WHEN** the teacher chooses the wheel
- **THEN** the stage shows number, title, class and count, the wheel stands still with all students who can be called, and the focus is on the start button

#### Scenario: Double click on a card
- **WHEN** the teacher double-clicks the card
- **THEN** the stage is open and no turn has started

### Requirement: Controls on the stage
Theme, sound, fullscreen and settings SHALL be available on the stage, also during a turn. The stage SHALL use the active theme.

Source: UI-006, REQ-091

#### Scenario: Change the theme during a turn
- **GIVEN** a turn is running
- **WHEN** the teacher changes the theme
- **THEN** the stage and the scene change their colors and the turn goes on

### Requirement: Back to the lobby
The teacher SHALL be able to return from the stage to the lobby with one action. The focus SHALL then be on the card of that game.

Source: REQ-003

#### Scenario: Return without a turn
- **GIVEN** a stage is open
- **WHEN** the teacher chooses another game
- **THEN** the lobby is shown

### Requirement: Start a turn
The start button SHALL start a turn. While the turn runs the button SHALL be gone, and the first story text SHALL appear.

Source: REQ-050

#### Scenario: Start with the button
- **GIVEN** the stage is open and students can be called
- **WHEN** the teacher activates the start button
- **THEN** the button is gone, a story text is shown and the game moves

### Requirement: One turn at a time
A start during a turn, or while a result is open, MUST NOT have any effect.

Source: REQ-051

#### Scenario: Double click on start
- **WHEN** the teacher double-clicks the start button and then presses Space
- **THEN** one turn runs from its beginning to its end, with one result

### Requirement: One key press does one thing
A key that is held down SHALL act only once. Its repeats MUST NOT reach a control that appears or gets the focus because of the first press. In a text field with several lines they SHALL keep their usual meaning.

Source: REQ-051, REQ-099

#### Scenario: Enter held on a card
- **WHEN** the teacher holds Enter on a game card
- **THEN** the stage is open and no turn has started

#### Scenario: Enter held on a result
- **WHEN** the teacher holds Enter on the control that records the turn
- **THEN** the turn is recorded once and no new turn starts

### Requirement: Winners are drawn before the game starts
A turn SHALL draw its students when it starts. The game SHALL act out this draw and MUST NOT change it.

Source: MAP-01, REQ-027

#### Scenario: Designated student
- **GIVEN** the teacher has designated a student
- **WHEN** a turn runs to its end
- **THEN** the game ends on this student, and the result shows the same one

### Requirement: Leaving cancels the turn
Leaving the stage during a turn SHALL cancel it: no result appears, nothing is recorded, and a designation stays.

Source: REQ-052, Q-01

#### Scenario: Leave in the middle
- **GIVEN** a turn with a designated student is running
- **WHEN** the teacher returns to the lobby and waits longer than the turn would have lasted
- **THEN** no result appears, the saved data is unchanged and the student is still designated

#### Scenario: Leave in the last moment
- **GIVEN** a turn would end within a tenth of a second
- **WHEN** the teacher returns to the lobby
- **THEN** no result appears and nothing is recorded

#### Scenario: Reload
- **GIVEN** a turn is running
- **WHEN** the page is reloaded
- **THEN** the lobby is shown and nothing has been recorded

### Requirement: Changes during a turn count from the next turn
Changes of settings, attendance, name list or called list during a turn MUST NOT change the students, the length or the winners of that turn.

Source: Q-06

#### Scenario: Settings and attendance
- **GIVEN** a turn for one student with a length of 8 seconds is running
- **WHEN** the teacher marks the drawn student absent and chooses three students and 20 seconds
- **THEN** the turn ends after 8 seconds with the drawn student, and the next one uses the new settings

### Requirement: Changing the class cancels the turn
When the active class changes during a turn, also because another window has deleted it, the turn SHALL be canceled and a message SHALL say what happened.

Source: Q-06

#### Scenario: Other class in the settings
- **GIVEN** a turn is running
- **WHEN** the teacher chooses another class in the settings
- **THEN** the stage shows the students of the other class without a turn, and a message says that the turn was canceled

#### Scenario: Class deleted in another window
- **GIVEN** a turn is running
- **WHEN** another window deletes the class
- **THEN** no result appears, and a message says that the class was deleted

### Requirement: A turn waits when nobody can watch
A turn SHALL stand still while the settings are open or the page is hidden, and go on from the same point afterwards.

Source: Q-06, UNK-02

#### Scenario: Settings during a turn
- **GIVEN** a turn is running
- **WHEN** the teacher opens the settings for longer than the turn lasts and closes them
- **THEN** no result has appeared meanwhile, and the turn goes on where it stood

#### Scenario: Tab in the background
- **GIVEN** a turn is running
- **WHEN** the page is hidden for longer than the turn lasts and shown again
- **THEN** the class still sees the rest of the turn

### Requirement: Story texts
During a turn the stage SHALL show what is happening in short texts that change at the story points of the game. Urgent moments SHALL look different. The texts SHALL be announced politely to screen readers.

Source: REQ-053

#### Scenario: Texts of a turn
- **GIVEN** a turn is running
- **WHEN** the game reaches its next story point
- **THEN** the text changes, and an urgent one has another color

### Requirement: Progress line
A line SHALL grow during the turn in proportion to its real length. It SHALL be full exactly when the turn ends, also for a game that lasts shorter or longer than the setting.

Source: REQ-054, GAP-06

#### Scenario: Half of the turn
- **WHEN** half of the turn has passed
- **THEN** the line is half as long as the screen is wide

#### Scenario: End of the turn
- **WHEN** the result opens
- **THEN** the line is full

### Requirement: The result opens by itself
At the end of a turn the result SHALL open without any action and SHALL show the drawn students.

Source: REQ-055

#### Scenario: End of a turn
- **GIVEN** a turn is running
- **WHEN** its length has passed
- **THEN** the result shows the students on whom the game ended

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

### Requirement: Space starts a turn
On a stage without a running turn, Space SHALL start one, whatever part of the page was clicked last, unless a control has the focus.

Source: REQ-098

#### Scenario: Presenter remote
- **GIVEN** the stage has just been opened, or a result has just been closed
- **WHEN** Space is pressed
- **THEN** exactly one turn starts

### Requirement: Space keeps its usual meaning elsewhere
Space MUST NOT start a turn in the lobby, while the settings or a result are open, while the teacher types, or while a control other than the start button has the focus.

Source: REQ-099, Q-05

#### Scenario: Settings are open
- **GIVEN** the settings are open over a stage
- **WHEN** Space is pressed on a turn-size option, in the name list, or without a focused control
- **THEN** no turn starts, and a space is typed in the name list

#### Scenario: Another control has the focus
- **GIVEN** the theme control on the stage has the focus
- **WHEN** Space is pressed
- **THEN** the theme changes and no turn starts

#### Scenario: Result is open
- **GIVEN** a result has just opened
- **WHEN** Space is pressed
- **THEN** the result stays open, nothing is recorded and no turn starts

### Requirement: Nothing runs on after a turn
After the end or cancellation of a turn, no animation of that turn SHALL run on.

Source: REQ-052

#### Scenario: After end and cancellation
- **WHEN** a turn has ended or has been canceled
- **THEN** the page asks the browser for no further animation frames

### Requirement: Reduced motion
When the system or the settings of the app ask for reduced motion, a turn SHALL show a still picture for each story point instead of moving pictures. Length, texts, picked students and result SHALL be the same. The live name SHALL stay empty until the last story point, because beside a still picture a passing name would look like the result.

Source: DEC-011, REQ-095

#### Scenario: Turn with reduced motion
- **GIVEN** the system or the app asks for reduced motion
- **WHEN** a turn runs
- **THEN** the picture changes only together with a story text, and the last one shows all drawn students

#### Scenario: Live name with reduced motion
- **GIVEN** the system or the app asks for reduced motion
- **WHEN** the wheel has not yet stopped for the last time
- **THEN** no live name is shown, and from the last stop on it is that of the picked student

### Requirement: The stage fits every supported screen
All controls and texts of the stage SHALL lie inside the viewport from 320 px width and on a landscape phone 320 px high. The live name SHALL be at least 40 px high at widths of 1280 px and more, unless the name is too long for one line.

Source: DEC-011, DEF-009, GAP-20

#### Scenario: Small screens
- **GIVEN** a viewport of 320 x 640 or 568 x 320 px and a class with long names
- **WHEN** the stage is shown before and during a turn
- **THEN** nothing is cut off, nothing scrolls sideways, and the scene is visible without scrolling

#### Scenario: Large screens
- **GIVEN** a viewport of 1280 x 720 or 1920 x 1080 px
- **WHEN** a turn runs
- **THEN** the live name has a text size of at least 40 px

#### Scenario: Resize during a turn
- **WHEN** the window is resized during a turn
- **THEN** the scene is drawn sharply in the new size and the turn goes on to the same students

#### Scenario: Screen with other pixels
- **WHEN** the window moves to a screen with another pixel ratio, such as a projector
- **THEN** the scene is drawn sharply there, also if its size and time do not change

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
