# student-selection Specification

## Purpose

Decides who can be picked for a turn and who is picked: fairly at random, without calling anybody twice in a round, or by the teacher's own choice for one turn.

## Requirements

### Requirement: Choose the turn size
The teacher SHALL be able to choose in the lobby and in the settings drawer whether a turn picks 1, 2 or 3 students. Both controls SHALL agree. The choice SHALL be saved and SHALL apply to every class. The default SHALL be 1.

Source: REQ-043, DEF-013

#### Scenario: Choose in the lobby
- **WHEN** the teacher chooses 3 students in the lobby and opens the settings
- **THEN** the control there also shows 3 as selected

#### Scenario: Choose in the drawer
- **WHEN** the teacher chooses 2 students in the drawer, closes it and reloads the page
- **THEN** the lobby shows 2 as selected, also after switching the class

#### Scenario: Data from before the setting existed
- **GIVEN** saved data without a turn size, or with one that is not allowed
- **WHEN** the app opens
- **THEN** the turn size is 1 and all other saved data is kept

### Requirement: No-repeat can be turned off
The settings drawer SHALL have a switch that keeps called students out of later turns. The choice SHALL be saved and SHALL apply to every class. The default SHALL be on.

Source: REQ-044, REQ-045

#### Scenario: Turn it off
- **GIVEN** one of 12 students has been called
- **WHEN** the teacher turns no-repeat off
- **THEN** all 12 can be picked, and the called list still shows the one student

#### Scenario: Turn it on again
- **GIVEN** no-repeat is off and one of 12 students is in the called list
- **WHEN** the teacher turns it on and reloads the page
- **THEN** 11 students can be picked

### Requirement: Only eligible students are picked
A turn SHALL pick only students of the active class who are present and, while no-repeat is on, are not in the called list.

Source: REQ-044, REQ-023

#### Scenario: Absent and called students
- **GIVEN** no-repeat is on, and one student is absent and another one called
- **WHEN** many turns are drawn
- **THEN** neither of them is ever picked

#### Scenario: Repeats allowed
- **GIVEN** no-repeat is off, and one student is absent and another one called
- **WHEN** many turns are drawn
- **THEN** the called student is picked sometimes and the absent one never

### Requirement: Lobby shows how many can be called
The lobby SHALL show how many students of the active class can be picked, out of how many, and the number of absent students when there are any. The text SHALL say what is counted. No other count SHALL be shown beside it in the same form.

Source: GAP-17, DEF-011, REQ-023

#### Scenario: Absent and called students
- **GIVEN** a class of 12 in which two students are absent and one present student has been called
- **WHEN** the lobby is shown
- **THEN** it says that 9 of 12 can be called and that 2 are absent

#### Scenario: Everyone present
- **GIVEN** a class of 12 without absences or calls
- **WHEN** the lobby is shown
- **THEN** it says that 12 of 12 can be called and does not mention absences

### Requirement: A turn picks as many students as the turn size
A turn SHALL pick as many different students as the turn size. When fewer are eligible, it SHALL pick all of them.

Source: REQ-043, REQ-047, REQ-048, DEC-006

#### Scenario: Several students
- **GIVEN** 12 eligible students and a turn size of 3
- **WHEN** a turn is drawn
- **THEN** three different students are picked

#### Scenario: Exactly enough
- **GIVEN** three eligible students and a turn size of 3
- **WHEN** a turn is drawn
- **THEN** all three are picked

#### Scenario: Fewer than the turn size
- **GIVEN** two eligible students and a turn size of 3
- **WHEN** a turn is drawn
- **THEN** both are picked, and nobody twice

### Requirement: The draw is fair
Without a designation, every eligible student SHALL have exactly the same chance to be picked, whatever the position in the list and the turn size.

Source: REQ-049

#### Scenario: Every possible draw
- **GIVEN** four eligible students and a turn size of 1, 2 or 3
- **WHEN** every possible sequence of random numbers is used once
- **THEN** each student is picked equally often, at each place of the result

#### Scenario: Large class
- **GIVEN** 35 eligible students
- **WHEN** many turns are drawn
- **THEN** the number of picks per student differs no more than chance explains

### Requirement: Nobody can be picked
When no student is eligible, a turn SHALL pick nobody, and the lobby SHALL say why and what the teacher can do. When a turn is requested, no game SHALL start, a message SHALL give the same reason, and the settings SHALL open.

Source: REQ-046, DEF-006

#### Scenario: Everyone present has been called
- **GIVEN** no-repeat is on, and every student is either called or absent
- **WHEN** the lobby is shown
- **THEN** it says so and names the reset of the called list, and a draw picks nobody

#### Scenario: Everyone is absent
- **GIVEN** every student is absent
- **WHEN** the lobby is shown
- **THEN** it points to the attendance list, and a draw picks nobody

#### Scenario: Class without students
- **GIVEN** the active class has no students
- **WHEN** the lobby is shown
- **THEN** it asks for a name list, and a draw picks nobody

#### Scenario: A turn is requested
- **GIVEN** a stage is open and nobody can be picked, for any of these reasons
- **WHEN** the teacher starts a turn
- **THEN** no game starts, a message gives the reason, the class settings open, and the stage shows the reason in place of the game

### Requirement: A counted turn raises the number of calls
When a turn is counted, each picked student's number of calls SHALL rise by one. While no-repeat is on, the student SHALL also join the called list, once at most.

Source: REQ-045, REQ-071

#### Scenario: No-repeat on
- **GIVEN** no-repeat is on
- **WHEN** a turn with two students is counted
- **THEN** both are in the called list, and each number of calls is one higher

#### Scenario: No-repeat off
- **GIVEN** no-repeat is off
- **WHEN** a turn is counted
- **THEN** the number of calls is one higher and the called list is unchanged

### Requirement: Called list
The class settings SHALL list the called students of the active class with roll number and full name, in the order in which they were called, and state how many there are. Long names SHALL stay fully visible.

Source: REQ-031, GAP-01

#### Scenario: Two called students
- **GIVEN** student 5 was called first and then student 2
- **WHEN** the class settings are shown
- **THEN** both are listed in this order with number and full name, and the count is 2

#### Scenario: Nobody called
- **GIVEN** no student of the class has been called
- **WHEN** the class settings are shown
- **THEN** the list says that nobody has been called

#### Scenario: Narrow viewport
- **GIVEN** 60 called students, some with very long names, and a viewport of 320 px
- **WHEN** the class settings are shown
- **THEN** no name is cut off and nothing scrolls sideways

### Requirement: The called list lasts
The called list SHALL be saved. It MUST NOT change when names are added, moved or removed for other students, or when attendance changes.

Source: REQ-101, REQ-013, REQ-025

#### Scenario: Reload
- **GIVEN** a student is in the called list
- **WHEN** the page is reloaded
- **THEN** the student is still in it

#### Scenario: Change of the name list
- **GIVEN** two students are in the called list
- **WHEN** the teacher saves a list that leaves one of them out and moves the other
- **THEN** the one who stays is still in the called list, with the new roll number, and the other one is not

#### Scenario: Attendance
- **GIVEN** a student is in the called list
- **WHEN** the student is marked absent and then present
- **THEN** the student is still in the called list

#### Scenario: Data from before the called list existed
- **GIVEN** saved classes without called students
- **WHEN** the app opens
- **THEN** nobody is called, and classes, names and absences are unchanged

### Requirement: Put one called student back
The teacher SHALL be able to take one student out of the called list with one action. All other recorded data of the student, including the number of calls, SHALL stay the same.

Source: REQ-031

#### Scenario: Wrong mark
- **GIVEN** three called students
- **WHEN** the teacher activates one of them in the called list
- **THEN** the other two remain, the student can be picked again, and calls and points are the same

#### Scenario: Double click
- **GIVEN** three called students
- **WHEN** the teacher double-clicks the first one
- **THEN** only this student is taken out

#### Scenario: Keyboard
- **WHEN** the teacher takes a student out with the keyboard
- **THEN** the focus stays in the called list

### Requirement: Reset the called list after a question
The teacher SHALL be able to empty the called list of the active class with one action. The app SHALL first ask, naming the class and the number of students. All other recorded data SHALL stay the same.

Source: REQ-032, DEF-005

#### Scenario: Confirm
- **GIVEN** several called students in two classes
- **WHEN** the teacher resets the list of the active class and confirms
- **THEN** nobody in this class is called, calls, points, perks and absences are the same, and the other class is unchanged

#### Scenario: Cancel
- **WHEN** the teacher asks for the reset and cancels
- **THEN** the called list is unchanged

#### Scenario: Nobody called
- **GIVEN** the called list is empty
- **WHEN** the teacher asks for the reset
- **THEN** no question appears and a message says that nobody has been called

### Requirement: Designate students for the next turn
The teacher SHALL be able to choose eligible students of the active class for the next turn, at most as many as the turn size. When that number is reached, a new choice SHALL replace the earliest one. The class settings SHALL show how many are chosen, or that the turn is random.

Source: REQ-026, DEC-001

#### Scenario: Turn size 1
- **GIVEN** the turn size is 1
- **WHEN** the teacher chooses one student and then another
- **THEN** only the second is chosen, and the status says 1 of 1

#### Scenario: Turn size 3
- **GIVEN** the turn size is 3
- **WHEN** the teacher chooses four students one after the other
- **THEN** the last three are chosen, and the status says 3 of 3

#### Scenario: Who is offered
- **GIVEN** no-repeat is on, and one student is absent and another one called
- **WHEN** the teacher opens the designation
- **THEN** neither of them is offered

### Requirement: Cancel a designation
The teacher SHALL be able to take back one chosen student, or all with one action.

Source: GAP-16

#### Scenario: One student
- **GIVEN** two students are chosen
- **WHEN** the teacher activates one of them again
- **THEN** only the other one is chosen

#### Scenario: All
- **GIVEN** two students are chosen
- **WHEN** the teacher cancels the designation
- **THEN** nobody is chosen and the status says that the turn is random

### Requirement: Designated students are picked
A turn SHALL pick all designated students and fill free places at random. The order of the picked students MUST NOT show who was designated.

Source: REQ-027, DEC-001

#### Scenario: Two of three
- **GIVEN** the turn size is 3 and two students are designated
- **WHEN** a turn is drawn
- **THEN** both are picked, and each other eligible student has the same chance for the third place

#### Scenario: Order
- **GIVEN** the turn size is 2 and one student is designated
- **WHEN** every possible sequence of random numbers is used once
- **THEN** the designated student is first as often as second

### Requirement: A designation lasts one turn
A designation SHALL be used up by the turn that finishes with it. A turn that is canceled MUST NOT use it up. A student designated while a turn is running SHALL stay designated for the next turn.

Source: REQ-028, Q-01

#### Scenario: Turn is canceled
- **GIVEN** a designated student
- **WHEN** a turn is drawn but does not finish
- **THEN** the student is still designated and is picked again in the next draw

#### Scenario: Turn is finished
- **GIVEN** a designated student
- **WHEN** a turn has finished
- **THEN** nobody is designated

#### Scenario: Designate during a turn
- **GIVEN** a turn that started with a designated student
- **WHEN** the teacher designates another student before the turn finishes
- **THEN** after the turn only the other student is designated

### Requirement: A designation that no longer fits ends
A student who can no longer be picked SHALL lose the designation at once, also when another window is the cause. When the active class changes, or the turn size becomes smaller than the number of designated students, the whole designation SHALL end.

Source: REQ-030, Q-01

#### Scenario: Student is marked absent
- **GIVEN** a student is designated
- **WHEN** the student is marked absent and then present
- **THEN** the student is not designated

#### Scenario: Student is removed
- **GIVEN** two designated students
- **WHEN** the teacher saves a name list without one of them
- **THEN** only the other one is designated

#### Scenario: Class is switched
- **GIVEN** a student is designated
- **WHEN** the teacher switches to another class and back
- **THEN** nobody is designated

#### Scenario: Smaller turn size
- **GIVEN** the turn size is 3 and two students are designated
- **WHEN** the teacher chooses a turn size of 1
- **THEN** nobody is designated

#### Scenario: Another window
- **GIVEN** a student is designated in one window
- **WHEN** another window marks the student as called or absent, or deletes the class
- **THEN** nobody is designated in the first window

### Requirement: A designation is not stored
A designation MUST NOT be written to the device. It SHALL exist only in the window in which it was made, until the page is closed or reloaded.

Source: REQ-029

#### Scenario: Reload
- **GIVEN** a student is designated
- **WHEN** the page is reloaded
- **THEN** nobody is designated

#### Scenario: Storage and other windows
- **GIVEN** the app is open in two windows
- **WHEN** a student is designated in one of them
- **THEN** the saved data is unchanged and the other window shows a random turn

### Requirement: Only the class settings show a designation
The app MUST NOT show outside the class settings that somebody is designated, neither in the lobby nor in a message. When the settings are opened, they SHALL show only the number of chosen students until the teacher opens the designation.

Source: DEC-001

#### Scenario: Lobby
- **WHEN** the teacher designates a student and closes the settings
- **THEN** the lobby looks exactly as before and no message is shown

#### Scenario: Settings are opened in front of the class
- **GIVEN** a student is designated
- **WHEN** the settings are closed and opened again
- **THEN** the status says how many are chosen, and the names are hidden until the teacher opens the designation

### Requirement: The settings open where the reason can be solved
When the settings open because nobody can be picked, they SHALL show the part that solves it without scrolling: the called list with its reset, the attendance list or the name list. The message MUST NOT cover the reset. The focus SHALL be on the title of that part. Pressing Space or Enter again MUST NOT change anything or move the part out of view.

Source: REQ-046, REQ-032, DEF-006

#### Scenario: Everybody has been called
- **GIVEN** 35 or 60 called students and a viewport of 1366 x 768, 1280 x 720, 390 x 844 or 568 x 320 px
- **WHEN** the teacher starts a turn
- **THEN** the title of the called list has the focus, and the title and the reset are completely in view and not covered by the message

#### Scenario: Everybody is absent
- **GIVEN** 35 absent students
- **WHEN** the teacher starts a turn
- **THEN** the attendance list is in view, and its title has the focus

#### Scenario: Class without students
- **GIVEN** the active class has no students
- **WHEN** the teacher starts a turn
- **THEN** the name list is in view, and its title has the focus

#### Scenario: After the last turn of a round
- **GIVEN** the result of a turn after which everybody has been called
- **WHEN** the teacher records it and goes on
- **THEN** the called list with its reset is in view, and its title has the focus

#### Scenario: Key pressed twice
- **GIVEN** everybody has been called
- **WHEN** the teacher presses Space or Enter to start a turn, and then again
- **THEN** no question opens, the called list is unchanged, and its reset is still in view

#### Scenario: Settings button
- **GIVEN** everybody has been called
- **WHEN** the teacher opens the settings with their button
- **THEN** they open at the top of the last used tab, with the focus on the close button

### Requirement: The reset stands above the called students
The reset of the called list SHALL stand between the title of the list and the names, so that it does not move down as the list grows.

Source: REQ-032

#### Scenario: Whole class called
- **GIVEN** 60 called students
- **WHEN** the class settings are shown
- **THEN** the reset stands above the first name, and is the first control after the title for the keyboard
