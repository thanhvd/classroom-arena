# presentation-settings Specification

## Purpose

Lets the teacher adapt how the app looks and sounds to the room, such as a bright projector or a dark classroom. It covers the theme, sound, voice, screen margin, text size and calmer effects.

## Requirements

### Requirement: Switch between light and dark theme
The app SHALL offer a light and a dark theme in the toolbar and in the settings drawer. The choice SHALL apply at once to every screen and SHALL be saved. The default SHALL be light.

Source: REQ-091

#### Scenario: Switch in the toolbar
- **GIVEN** the light theme is active
- **WHEN** the teacher uses the theme control in the toolbar
- **THEN** the lobby and the drawer use the dark theme, and the drawer shows dark as selected

#### Scenario: Switch in the drawer
- **GIVEN** the dark theme is active
- **WHEN** the teacher selects light in the drawer
- **THEN** the whole app changes to light

#### Scenario: Theme after a reload
- **GIVEN** the teacher has chosen dark
- **WHEN** the page is reloaded
- **THEN** the app opens in the dark theme

#### Scenario: First run
- **GIVEN** no saved data exists
- **WHEN** the app opens
- **THEN** the light theme is active, whatever the system preference is

### Requirement: Sound can be turned on and off
The app SHALL offer sound on and off in the toolbar of lobby and stage and in the settings. The choice SHALL be saved and SHALL act at once, also on a sound that is being played. The default SHALL be on.

Source: REQ-088

#### Scenario: Sound off
- **GIVEN** sound is off
- **WHEN** a turn runs to its result and an answer clock runs to its end
- **THEN** no sound is played, and after a reload sound is still off

#### Scenario: Turned off during a sound
- **GIVEN** a turn is running with sound
- **WHEN** the teacher turns sound off
- **THEN** it is silent at once, and the turn goes on

### Requirement: Sounds of a turn
With sound on, each story point of every game SHALL have a sound, urgent ones a different one, and the opening of the result a further one. A sound MUST NOT differ by who was drawn.

Source: REQ-088, REQ-053

#### Scenario: A whole turn
- **GIVEN** sound is on
- **WHEN** a turn runs to its result
- **THEN** a sound is heard at each story text and when the result opens

### Requirement: A turn never waits for sound or voice
Texts, pictures, length and result of a turn SHALL be the same whether sound and voice work, are turned off, are missing, or are refused by the browser. Sound SHALL start only after an action of the teacher.

Source: REQ-088, REQ-090

#### Scenario: Browser without sound and voice
- **GIVEN** a browser that has no sound or refuses it, and no speech, while both are turned on
- **WHEN** a turn runs
- **THEN** the result opens on time and no error is shown

#### Scenario: Before the first action
- **WHEN** the page has been opened and nothing was pressed
- **THEN** the app has not asked the browser for sound

### Requirement: Silence when a turn ends or waits
Whatever ends a turn or closes its result SHALL stop its sound and voice in the same moment. A turn that waits, because the settings are open or the page is hidden, SHALL be silent.

Source: REQ-052, Q-06

#### Scenario: Leaving
- **GIVEN** a turn is running with sound and voice
- **WHEN** the teacher returns to the lobby, or the class is changed
- **THEN** sound and voice stop at once, and nothing is heard later

#### Scenario: Closing the result
- **GIVEN** the names are being read out
- **WHEN** the teacher closes the result, presses Esc, or records the turn
- **THEN** sound and voice stop at once

#### Scenario: Waiting
- **GIVEN** a turn is running with sound and voice
- **WHEN** the teacher opens the settings, or the page is hidden
- **THEN** it is silent at once and stays so until the turn goes on

### Requirement: Voice for opening and names
The settings SHALL offer a Vietnamese voice. With it on, the voice SHALL open each turn with a sentence that names the game, and SHALL read out the full names of the picked students when the result is shown. The choice SHALL be saved. The default SHALL be off.

Source: REQ-089

#### Scenario: Three students
- **GIVEN** the voice is on and the turn size is 3
- **WHEN** a turn runs
- **THEN** one sentence opens it, and one with the three names follows when the result is shown

#### Scenario: Off by default
- **GIVEN** the app has been opened for the first time
- **WHEN** a turn runs
- **THEN** nothing is spoken

### Requirement: The voice does not give the result away
No name of a student SHALL be spoken before the result is shown, even if the picture or a story text already shows it.

Source: REQ-089, MAP-01

#### Scenario: During the turn
- **GIVEN** the voice is on
- **WHEN** a turn is running
- **THEN** nothing that is spoken contains the name of a student

### Requirement: Names are spoken on the device only
The app SHALL speak only with a voice that is Vietnamese and that the browser reports as working on the device. It MUST NOT give any text to another voice, because such voices send it to a server.

Source: REQ-104, GAP-14

#### Scenario: Only an online voice
- **GIVEN** the only Vietnamese voice of the browser works online
- **WHEN** a turn runs with the voice on
- **THEN** nothing is given to the browser to speak

#### Scenario: Several voices
- **GIVEN** the browser has an online Vietnamese voice, an English voice on the device, and a Vietnamese voice on the device
- **WHEN** a turn runs with the voice on
- **THEN** only the last one speaks

### Requirement: Missing voice is explained
While there is no Vietnamese voice on the device, the settings SHALL say so beside the switch, and that turns run without it. Voices that the browser reports later SHALL be taken into account without a reload.

Source: REQ-090

#### Scenario: No voice
- **GIVEN** the device has no Vietnamese voice
- **WHEN** the teacher opens the display settings
- **THEN** a text at the switch says so, and assistive technology reads it with the switch

#### Scenario: Voice reported late
- **GIVEN** the browser reports its voices only after the settings were opened
- **WHEN** a Vietnamese voice on the device is among them
- **THEN** the text disappears, and the next turn is spoken

### Requirement: Text size
The settings SHALL offer a text size of 100, 125 and 150%. Texts of lobby, settings, stage, result and questions SHALL then be really 1.25 or 1.5 times as large, except where a name, a story text or a formula already fills the width. The live name grows to 1.25 times at most, so that the picture keeps its height. The choice SHALL be saved. The default SHALL be 100.

Source: REQ-093, DEF-008, DEC-010

#### Scenario: Factor
- **GIVEN** a viewport of 1280 x 720 or 1920 x 1080 px
- **WHEN** 125 or 150% is chosen
- **THEN** title, story text, start button, names and controls of the result, question and clock have 1.25 or 1.5 times the text size they have at 100%

#### Scenario: Student labels in a game
- **GIVEN** a viewport of 1280 x 720, 1536 x 730 or 1920 x 1080 px, with or without the margin
- **WHEN** a larger text size is chosen
- **THEN** labels that have room in their place, such as short names on a wheel of few students, are drawn larger, and names that already fill their place stay as large as at 100%, to within 5%

### Requirement: Text size on small screens
On a screen up to 40rem wide or up to 30rem high text SHALL grow to 125% at most. While 150% is chosen there, and only then, the settings SHALL say so.

Source: REQ-093, DEF-009

#### Scenario: Small screen
- **GIVEN** a viewport of 320 x 640 or 568 x 320 px
- **WHEN** the teacher chooses 150%
- **THEN** text is shown at 125%, and a text at the setting says so

### Requirement: Large text stays usable
At every text size, with and without the margin, nothing SHALL be cut off, nothing SHALL need sideways scrolling, and every control SHALL be reachable, at 320 x 640, 568 x 320, 1280 x 720, 1536 x 730 and 1920 x 1080 px. The whole stage SHALL fit without scrolling on each of them. A control that has the focus SHALL NOT be covered.

Source: REQ-093, DEC-011, DEF-009

#### Scenario: Largest text
- **GIVEN** a text size of 150%, a margin, a turn size of 3 and long names
- **WHEN** lobby, settings, stage, result and question are used on each of these screens
- **THEN** nothing is cut off and each control can be brought into view

### Requirement: Result with large text on a low screen
On the three wide screens, with names of usual length, all cards and the last buttons SHALL be in view when the result opens. With a question, the last buttons and the grades SHALL stay in view, and the cards until one is chosen; the question gets smaller and scrolls. Where that leaves it less than about three lines, names and cards give way first.

Source: REQ-093, DEC-011

#### Scenario: Result opens
- **GIVEN** a viewport of 1280 x 720 or 1536 x 730 px, a text size of 125 or 150%, and one to three students
- **WHEN** the result opens
- **THEN** the three cards and the last buttons are completely in view without scrolling

#### Scenario: Question, card and grade
- **GIVEN** the same screens and text sizes, and a question longer than the screen
- **WHEN** the question is shown, a card is chosen and a grade is given
- **THEN** names, grades and the last buttons stay in view without scrolling, and the question scrolls in its own area

### Requirement: Margin for cropped screens
The settings SHALL offer a margin for TVs that crop the edges. With it on, everything the app shows SHALL keep a distance of about 4% of width and height from the edges of the screen. The choice SHALL be saved. The default SHALL be off.

Source: REQ-092

#### Scenario: Margin on
- **GIVEN** a viewport of 1920 x 1080 px
- **WHEN** the teacher turns the margin on
- **THEN** stage, settings, result and messages lie at least 75 px from the left and right and 43 px from the upper and lower edge

### Requirement: Shake strength
The settings SHALL offer a strength for the shaking of the picture, from 0 to 100% in steps of 5. It SHALL apply to every game. At 0 the picture MUST NOT shake. The choice SHALL be saved. The default SHALL be 70.

Source: REQ-094, UNK-07

#### Scenario: Strength has an effect
- **GIVEN** a game asks for shaking at a moment
- **WHEN** the same moment is shown at 100, 50 and 0%
- **THEN** the picture is moved, moved half as far, and not moved; also on the largest screen by no more than 20 px

#### Scenario: Texts and controls
- **WHEN** the picture shakes
- **THEN** story text, live name and controls stand still

### Requirement: Reduce flashing
The settings SHALL offer to reduce flashing. With it on, the picture MUST NOT light up at strong moments. The choice SHALL be saved. The default SHALL be off.

Source: REQ-094, REQ-095

#### Scenario: Strong moment
- **GIVEN** a game asks for a flash at a moment
- **WHEN** that moment is shown with and without the option
- **THEN** the picture lights up only without it

### Requirement: No setting makes the picture flash too often
With every combination of settings, and whatever a game asks for, the picture MUST NOT flash more than three times a second on more than a quarter of any 10 degree field of view (WCAG 2.3.1). This field is taken as a third of the width and height of the viewport, as WCAG does with 341 x 256 px on a screen of 1024 x 768 px. A flash is a change of relative luminance by 0.1 or more and back, where the darker side is below 0.8, measured on averages of 8 x 8 px.

Source: DEC-011, REQ-095

#### Scenario: Strongest effects
- **GIVEN** 100% shaking, flashing not reduced, and a wheel with 3, 12 or 60 students at 1280 x 720 px, or with 60 students at 1920 x 1080 px
- **WHEN** a turn that picks three students runs
- **THEN** the limit is kept during the whole turn

#### Scenario: A game asks for too much
- **GIVEN** a game asks for ten flashes and ten shakes in a second
- **WHEN** its picture is shown
- **THEN** it lights up once and shakes once in that second

### Requirement: Reduce motion
The settings SHALL offer to reduce motion. This option and the setting of the system SHALL have the same effect, and either one SHALL be enough: still pictures in a turn, no shaking, no lighting up, and no movement of cards and drawer. The choice SHALL be saved. The default SHALL be off.

Source: REQ-094, REQ-095, DEC-011

#### Scenario: Either one
- **WHEN** a turn runs with only the option of the app, or with only the setting of the system
- **THEN** the picture changes only together with a story text

### Requirement: Settings of older data
A display or sound setting that is missing in the saved data, or has a value that is not allowed, SHALL get its default, and all other saved data SHALL be kept.

Source: REQ-101, REQ-103

#### Scenario: Data from before these settings
- **GIVEN** saved data without these settings, or with a shake strength of 73 and a text size of 120
- **WHEN** the app opens
- **THEN** each of them has its default, and classes, questions and other settings are kept
