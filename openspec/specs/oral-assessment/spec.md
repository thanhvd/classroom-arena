# oral-assessment Specification

## Purpose

Turns the result of a turn into an oral test: draws a question, times the answer, keeps the points of each student, and hands them to the teacher as a file.

## Requirements

### Requirement: Draw a question
The result SHALL offer to draw a question from the bank. It SHALL then show subject, text with formulas, the full answer time and the controls for grading. The clock MUST NOT start by itself.

Source: REQ-078, REQ-085

#### Scenario: First question
- **GIVEN** a result is open and the bank has questions
- **WHEN** the teacher draws a question
- **THEN** the result shows its subject and text, a stopped clock with the full time, and three grades, and nothing is saved

#### Scenario: Double click
- **WHEN** the teacher double-clicks the control
- **THEN** one question is drawn, and nothing that appears under the pointer is pressed

### Requirement: The question draw is fair
Each question of the bank SHALL have the same chance, whoever was picked and whatever was drawn before.

Source: REQ-078, REQ-049

#### Scenario: Every possible random number
- **WHEN** every possible random number is used once
- **THEN** each question is drawn equally often

### Requirement: Change the question
The teacher SHALL be able to draw another question. It MUST differ from the one on screen, each of the others SHALL have the same chance, the clock SHALL be full and stopped again, and the answer hidden.

Source: REQ-079

#### Scenario: Another question
- **GIVEN** a question is shown, its answer is open and the clock is running
- **WHEN** the teacher asks for another one
- **THEN** a different question is shown with a full, stopped clock and a hidden answer

#### Scenario: The same question twice in the bank
- **GIVEN** the bank holds the question on screen twice, and one other
- **WHEN** the teacher asks for another one
- **THEN** the other question is shown

#### Scenario: Only one question
- **GIVEN** the bank has only the question on screen
- **WHEN** the teacher asks for another one
- **THEN** question, clock and answer stay as they are, and the result says that there is no other question

### Requirement: Empty bank
When the bank is empty, drawing SHALL show no question. The result SHALL stay open and say where questions are added.

Source: REQ-080

#### Scenario: Draw from an empty bank
- **GIVEN** the bank is empty
- **WHEN** the teacher draws a question
- **THEN** the result says that the bank is empty and that questions are added in the settings

### Requirement: The drawn question stays
A question on screen SHALL stay until the teacher changes it or the result closes, whatever happens to the bank.

Source: REQ-078, REQ-101

#### Scenario: Deleted in another window
- **GIVEN** a question is shown
- **WHEN** another window deletes it from the bank
- **THEN** it stays on screen with its answer, and grading works

### Requirement: The suggested answer is hidden at first
When a question has an answer, the answer SHALL be hidden until the teacher asks for it, and the same control SHALL hide it again. While it is hidden, the page MUST NOT hold it for screen readers either.

Source: REQ-081

#### Scenario: Show and hide
- **GIVEN** a question with an answer is shown
- **WHEN** the teacher uses the control twice
- **THEN** the answer appears with its formulas and disappears again, and the text of the control says what it does next

### Requirement: No answer control without an answer
When a question has no answer, the result SHALL NOT offer to show one.

Source: REQ-082

#### Scenario: Question without an answer
- **WHEN** a question without an answer is shown
- **THEN** there is no control for the answer

### Requirement: Start, pause and resume the clock
The teacher SHALL be able to start, pause and resume the clock with one control. It SHALL count down in whole seconds, hold while paused and go on from the same value. After the end the same control SHALL start it anew with the full time.

Source: REQ-083

#### Scenario: Pause
- **GIVEN** the clock of 60 seconds has run for 10 seconds
- **WHEN** the teacher pauses it, waits, and resumes it for 5 seconds
- **THEN** it shows 50 seconds during the pause and 45 afterwards

#### Scenario: Double click
- **WHEN** the teacher double-clicks the control
- **THEN** the clock starts and keeps running

### Requirement: The clock follows real time
The remaining time SHALL be measured, not counted in steps, so that a hidden tab or a busy computer does not lengthen it.

Source: REQ-083

#### Scenario: Steps are missed
- **GIVEN** the clock is running
- **WHEN** the browser gives the page no time for 20 seconds
- **THEN** the clock then shows 20 seconds less

#### Scenario: The end is missed
- **WHEN** the browser gives the page no time until after the end
- **THEN** the clock shows the end and never a negative time

### Requirement: The end of the time is noticed without sound
In the last 5 seconds the clock SHALL stand out by a different color and shape. At the end it SHALL stop, and words large enough for the last row SHALL say that the time is over. Nothing SHALL flash. Screen readers SHALL be told both.

Source: REQ-084, REQ-095, REQ-099

#### Scenario: Last seconds and end
- **GIVEN** the clock is running
- **WHEN** 5 seconds are left, and when the time is over
- **THEN** the clock changes its look, and at the end it says that the time is over; a status area says both

#### Scenario: Grading after the end
- **WHEN** the time is over
- **THEN** answer, question and grades can be used as before

### Requirement: The clock ends with the result
The clock SHALL stop for good when the result closes in any way. The next result SHALL start without a question.

Source: Q-02, UNK-10

#### Scenario: Closed while running
- **GIVEN** the clock is running
- **WHEN** the teacher closes the result, presses Esc, records the turn, or records it and goes on
- **THEN** nothing keeps counting, and nothing says later that the time is over

### Requirement: Answer time is a setting
The settings SHALL offer 30, 60 and 90 seconds for the answer. The default SHALL be 60. The choice SHALL be saved, apply to every class, and count from the next turn on.

Source: REQ-085, Q-06

#### Scenario: Other time
- **GIVEN** the teacher has chosen 30 seconds and reloaded the page
- **WHEN** a question is drawn
- **THEN** the clock shows 30 seconds

#### Scenario: Data from before the setting existed
- **GIVEN** saved data without this setting, or with a value that is not allowed
- **WHEN** the app opens
- **THEN** 60 seconds are chosen and all other saved data is kept

### Requirement: Give points
While a question is shown, the teacher SHALL be able to give 10 or 8 points to all picked students with one action. The points SHALL be added to the total of each and saved at once, before the turn is recorded. Calls and the called list SHALL stay as they are.

Source: REQ-086

#### Scenario: One and three students
- **GIVEN** a result with one or three students, some with points from earlier turns
- **WHEN** the teacher gives 10 points
- **THEN** each has 10 points more, also after a reload, nobody else has, and nobody counts as called

#### Scenario: A later turn
- **GIVEN** a student got 10 points in an earlier turn
- **WHEN** the student is picked again and gets 8
- **THEN** the total is 18

### Requirement: A second grade replaces the first
Within one turn only the last grade SHALL count, however often and however fast the teacher clicks, and whichever questions were shown. The result SHALL show which grade counts.

Source: DEC-003, DEF-001

#### Scenario: Corrected grade
- **GIVEN** the picked student had 18 points and has just got 10 more
- **WHEN** the teacher chooses 8, then 8 again with a double click
- **THEN** the total is 26 and the grade of 8 is marked

#### Scenario: Another window has saved in between
- **GIVEN** a grade of 10 was saved, and another window has then given the same student 8 points in a turn of its own
- **WHEN** the teacher changes the grade from 10 to 8
- **THEN** the student has 16 points from these two turns

#### Scenario: The first grade was lost
- **GIVEN** a grade of 10 could not be saved, and newer data of another window has replaced it
- **WHEN** the teacher gives 8 points
- **THEN** the student has exactly 8 points more than in the newer data

### Requirement: Grade without points
The teacher SHALL be able to choose a grade without points, worded as encouragement. It SHALL leave the total as it was before this turn, and the result SHALL say that the grade was saved without points.

Source: REQ-087, DEC-003

#### Scenario: No points
- **WHEN** the teacher chooses this grade first
- **THEN** the totals are unchanged and the result says so

#### Scenario: After points by mistake
- **GIVEN** the teacher has given 10 points in this turn
- **WHEN** the teacher chooses this grade
- **THEN** the 10 points are gone again

### Requirement: Points stay when the result is closed
Points SHALL stay when the result is closed without recording. Before closing, the result SHALL say that the points stay and that the students can still be called; the closing control SHALL say it too. After closing, a message SHALL name both facts.

Source: DEC-004

#### Scenario: Close and Esc
- **GIVEN** a student has got 10 points
- **WHEN** the teacher closes the result, or presses Esc
- **THEN** the points are kept, the student is not called, and a message says that the turn was not recorded and the points were saved

#### Scenario: No grade was given
- **WHEN** the teacher closes a result in which nobody was graded
- **THEN** nothing speaks of points

### Requirement: Only stored points are called saved
The result SHALL say inside itself what became of a grade, for each picked student. It MUST NOT call points saved that are not in the storage of the device, also when that changes later. When points were not saved or were lost, it SHALL say so and what to do. An earlier grade of the turn that is still stored SHALL then be named. The message after closing or recording SHALL say this too.

Source: UNK-08, REQ-101

#### Scenario: Saving fails
- **GIVEN** the device refuses to save
- **WHEN** the teacher gives 10 points
- **THEN** the result says that they could not be saved and count only until the page is closed, and never that they were saved

#### Scenario: Try again
- **GIVEN** a grade could not be saved, and the device can save again
- **WHEN** the teacher clicks the same grade once more
- **THEN** the points are saved once and the result says so

#### Scenario: Lost to another window
- **GIVEN** a grade could not be saved
- **WHEN** newer data of another window replaces it
- **THEN** the result says that the points are lost, no grade is marked, and the teacher is asked to give it again

#### Scenario: A second grade cannot be saved
- **GIVEN** a grade of 10 was saved, and the device now refuses to save
- **WHEN** the teacher chooses the grade without points and closes the result
- **THEN** the result and the message after closing say that the new grade was not saved and that 10 points are still stored

#### Scenario: Another window empties the storage
- **GIVEN** a grade of 10 was saved
- **WHEN** another window deletes all data of the app
- **THEN** the result no longer calls the points saved, and the same grade clicked again saves them with all other data

#### Scenario: Recorded after the points were lost
- **GIVEN** a grade could not be saved, and another window has saved newer data
- **WHEN** the teacher records the turn
- **THEN** the turn is recorded, and the message says that the points are lost

#### Scenario: Data this window cannot read
- **GIVEN** another window has saved data in an unknown format
- **WHEN** the teacher gives points
- **THEN** the result says that they were not saved, and the data of the other window is unchanged

### Requirement: Points only for students of the class
A picked student who has left the class SHALL NOT get points, and the result SHALL name this student as left out. When the class is gone, nobody SHALL get points and the result SHALL say so.

Source: REQ-086, REQ-101

#### Scenario: One of three has gone
- **GIVEN** a result with three students, and another window has removed one
- **WHEN** the teacher gives points
- **THEN** two get them, and the result names these two as saved and the third as left out

#### Scenario: Class is gone
- **GIVEN** another window has deleted the class
- **WHEN** the teacher gives points
- **THEN** nothing is saved and the result says that the class was deleted

### Requirement: Points survive a second window
Points SHALL be added to the newest saved data, so that neither they nor changes of another window are lost.

Source: REQ-101

#### Scenario: Another window has saved first
- **GIVEN** another window has saved a new class that this one has not noticed yet
- **WHEN** the teacher gives points
- **THEN** the saved data has the new class and the points

### Requirement: Points are never replaced by a default
Data from before points existed SHALL be read, and its students have none. When saved points do not have the expected structure, the saved data SHALL count as unreadable and be kept as a copy, because a default would erase the points.

Source: REQ-102, REQ-103

#### Scenario: Older data
- **GIVEN** saved data without points
- **WHEN** the app opens
- **THEN** all of it is kept and every student has 0 points

#### Scenario: Damaged points
- **GIVEN** saved data in which the points of one student are not whole numbers
- **WHEN** the app opens
- **THEN** a copy with these data is kept and a message says so

### Requirement: Write the score file
The class settings SHALL offer the scores of the active class as a file named `SoDiem_` and the class name. It SHALL have one row for each student in roster order, with roll number, full name, whether the student is in the called list, number of calls, total of points, and last card.

Source: REQ-021

#### Scenario: Class with history
- **GIVEN** a class with students who have calls, points, cards, or none of these
- **WHEN** the teacher asks for the file
- **THEN** the browser gets a file with a header and one row for each student with these six values, and the saved data is unchanged

#### Scenario: Empty class
- **GIVEN** the class has no students
- **WHEN** the teacher asks for the file
- **THEN** no file is written and a message says why

#### Scenario: Stays on the device
- **WHEN** the file is written
- **THEN** no request leaves the page, and the settings say that the file holds names and is only stored on this computer

### Requirement: The score file opens in Excel
The file SHALL be a table that Excel with Vietnamese settings opens into columns with all letters right: UTF-8 with a byte-order mark, semicolons between cells, and CRLF after each row. Cells with semicolons, quotes or line breaks SHALL stay one cell.

Source: REQ-022, UNK-09

#### Scenario: Bytes of the file
- **WHEN** the file is written for a class with Vietnamese names
- **THEN** it starts with the byte-order mark, every row ends with CRLF, and a reader for semicolon tables gets the names unchanged

#### Scenario: Signs of the format in a name
- **GIVEN** a student is stored as `Lê "Tí" An; lớp phó`
- **WHEN** the file is read again
- **THEN** the name is in one cell with every sign

### Requirement: Nothing in the score file runs as a formula
A name or card that starts with `=`, `+`, `-` or `@`, or has such a sign after a separator, also with spaces or quotes between them, SHALL be written so that a spreadsheet shows it as text.

Source: UNK-09

#### Scenario: Name that looks like a formula
- **GIVEN** students are stored as `=1+1`, `+84 An`, `-An`, `@An`, `An,=1+1` and `An,"=1+5"`
- **WHEN** the file is written
- **THEN** an apostrophe stands before each of these signs, and all other names are unchanged

### Requirement: Safe file name
The name of the score file SHALL be allowed on Windows, macOS and Linux for every class name, and SHALL keep Vietnamese letters.

Source: REQ-021

#### Scenario: Class name with signs
- **GIVEN** the class is called `=6A/2: Toán?` or has 300 letters
- **WHEN** the file is written
- **THEN** its name has no sign that Windows refuses, ends with `.csv`, and is not longer than 100 characters

### Requirement: The question view can be read from the last row
At 1280 x 720 px and more, names, question, clock, grades and controls SHALL all be visible without scrolling for a question of normal length, with up to three students and with cards. The question SHALL then have a text size of at least 28 px, and the clock of at least 40 px.

Source: REQ-078, DEC-011, UNK-08

#### Scenario: Projector
- **GIVEN** one or three picked students with names of 35 letters, cards, and a viewport of 1280 x 720 or 1536 x 730 px
- **WHEN** a question with a system of two equations is shown, and when points have been given
- **THEN** nothing has to be scrolled

#### Scenario: Long question
- **GIVEN** a question of 40 lines, or with a formula wider than the screen
- **WHEN** it is shown on such a screen
- **THEN** it scrolls in its own area, and clock, grades and controls stay in view

### Requirement: The question view works on small screens
From 320 px width, and on a low screen such as 568 x 320 px, no part of the question view SHALL be cut off, and each control SHALL be reachable by scrolling.

Source: DEC-011

#### Scenario: Small screens
- **GIVEN** three picked students with very long names, and a viewport of 320 x 640 px, also with 200% text, or of 568 x 320 px
- **WHEN** a question is shown with its answer, and points have been given
- **THEN** nothing sticks out sideways and each control can be reached

### Requirement: The question view works without mouse and sight
All controls SHALL be usable with the keyboard, and the focus MUST NOT get lost when a control disappears. A new question, a shown answer and the result of grading SHALL be announced. The marked grade SHALL be told apart by more than its color.

Source: REQ-099

#### Scenario: Keyboard
- **WHEN** the teacher draws a question with Enter
- **THEN** the focus is on the question, the arrow keys scroll it when it is long, and Tab leads to the controls

#### Scenario: First question
- **WHEN** the first question of a result is drawn
- **THEN** the focus goes to an area that has the text of the question as its description

#### Scenario: Screen reader
- **WHEN** a question is changed, an answer is shown or points are given
- **THEN** the new text stands in an area whose changes are announced, and the grade in force is marked as pressed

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
