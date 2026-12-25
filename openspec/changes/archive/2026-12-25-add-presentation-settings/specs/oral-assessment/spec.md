# Spec Delta

## ADDED Requirements

### Requirement: The end of the time can be heard
With sound on, the answer clock SHALL beep once in each of the last 5 seconds and play a longer, different tone at the end. Pausing the clock, another question, and closing the result SHALL stop its sound at once.

Source: REQ-084, Q-02

#### Scenario: Last seconds
- **GIVEN** sound is on and the clock is running
- **WHEN** the time runs out
- **THEN** there is a beep at 5, 4, 3, 2 and 1 seconds, the final tone at the end, and nothing before or after

#### Scenario: Pause in the last seconds
- **GIVEN** the clock has beeped at 4 seconds
- **WHEN** the teacher pauses it and lets it go on
- **THEN** it is silent during the pause, and the next beep is that of 3 seconds

#### Scenario: Pause after the end
- **GIVEN** the time is over, but a busy computer has not shown it yet
- **WHEN** the teacher presses the pause button
- **THEN** the clock shows the end and plays the final tone

#### Scenario: Closed during the final tone
- **GIVEN** the final tone is being played
- **WHEN** the teacher closes the result
- **THEN** it is silent at once
