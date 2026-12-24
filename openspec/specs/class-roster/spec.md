# class-roster Specification

## Purpose

Lets teachers keep their real classes in the app: several classes, student names from a pasted list or a file, and who is absent, without losing a student's history by accident.

## Requirements

### Requirement: Sample class on first run
The app SHALL start with one active sample class of 35 invented student names when no class data has been saved.

Source: REQ-102, DEC-008

#### Scenario: First run
- **GIVEN** no saved data exists
- **WHEN** the teacher opens the class settings
- **THEN** a sample class with 35 students is active

#### Scenario: Data from before classes existed
- **GIVEN** saved data holds settings but no classes
- **WHEN** the app opens
- **THEN** the sample class is active and the saved settings are kept

### Requirement: Create a class
The teacher SHALL be able to add a class by giving it a name. The new class SHALL become active and SHALL have no students.

Source: REQ-004, DEC-008

#### Scenario: Add a class
- **WHEN** the teacher adds a class named "Lớp 7B"
- **THEN** "Lớp 7B" is the active class, has no students, and a message names it

### Requirement: Blank class name is refused
The app MUST NOT save a class name without visible characters, neither for a new class nor when renaming. It SHALL say that a name is needed and let the teacher correct it.

Source: Q-04, DEF-007

#### Scenario: New class with spaces only
- **WHEN** the teacher adds a class and enters only spaces as its name
- **THEN** no class is created, a message asks for a name, and the entry stays open

#### Scenario: Rename to nothing
- **WHEN** the teacher clears the name while renaming a class and confirms
- **THEN** the class keeps its old name and a message asks for a name

### Requirement: Canceling a class dialog changes nothing
Canceling the dialog for a new class, a new name or a deletion SHALL leave all classes and the active class unchanged. The settings drawer SHALL stay open.

Source: REQ-005

#### Scenario: Cancel with the button
- **GIVEN** the teacher has entered a name for a new class
- **WHEN** the teacher cancels
- **THEN** no class is created and the active class is the same

#### Scenario: Cancel with Esc
- **GIVEN** a class dialog is open
- **WHEN** Esc is pressed
- **THEN** the dialog closes, nothing has changed, and the settings drawer is still open

### Requirement: Switch the active class
The teacher SHALL be able to choose the active class in the lobby and in the settings drawer. Roster and attendance SHALL follow, and the choice SHALL be saved.

Source: REQ-006

#### Scenario: Switch in the drawer
- **GIVEN** two classes with different students
- **WHEN** the teacher chooses the other class in the drawer
- **THEN** its students and absences are shown, and the lobby shows the same class as active

#### Scenario: Switch in the lobby
- **GIVEN** two classes
- **WHEN** the teacher chooses the other class in the lobby and reloads the page
- **THEN** that class is still active

### Requirement: Rename a class
The teacher SHALL be able to rename the active class. The new name SHALL appear wherever the class is named, and its students SHALL stay unchanged.

Source: REQ-007

#### Scenario: New name
- **WHEN** the teacher renames the active class to "Lớp 9C"
- **THEN** the selectors in the lobby and the drawer show "Lớp 9C" and the students are the same

#### Scenario: Another window acts during the rename
- **GIVEN** the teacher is entering a new name for a class
- **WHEN** another window switches to a different class, and the teacher confirms
- **THEN** the class the entry was opened for has the new name, and no other class is renamed

#### Scenario: Class deleted during the rename
- **GIVEN** the teacher is entering a new name for a class
- **WHEN** another window deletes that class, and the teacher confirms
- **THEN** nothing changes and a message says that the class was deleted

### Requirement: Delete a class after confirmation
The app SHALL delete the active class only after the teacher has confirmed it. The question SHALL name the class and its number of students. A remaining class SHALL then become active.

Source: REQ-008

#### Scenario: Confirm the deletion
- **GIVEN** two classes
- **WHEN** the teacher deletes the active class and confirms
- **THEN** the class is gone and the other one is active

#### Scenario: Decline the deletion
- **GIVEN** two classes
- **WHEN** the teacher asks to delete the active class and then cancels
- **THEN** both classes still exist

#### Scenario: Another window acts during the question
- **GIVEN** the question names a class
- **WHEN** another window switches to a different class, and the teacher confirms
- **THEN** the class named in the question is deleted and no other one

#### Scenario: Class deleted during the question
- **GIVEN** the question names a class
- **WHEN** another window deletes that class, and the teacher confirms
- **THEN** no other class is deleted and a message says that the class was already deleted

### Requirement: Keep at least one class
The app MUST NOT delete the only class.

Source: REQ-009

#### Scenario: Delete the only class
- **GIVEN** exactly one class
- **WHEN** the teacher asks to delete it
- **THEN** it still exists and a message says that one class must remain

### Requirement: Save a pasted roster
Saving the name list SHALL turn each line that is not blank into one student of the active class, in line order, with roll numbers from 1.

Source: REQ-010

#### Scenario: Clean list
- **GIVEN** an empty class
- **WHEN** the teacher pastes 12 names, one per line, and saves
- **THEN** the class has these 12 students, numbered 1 to 12, and a message states the number

#### Scenario: Large class
- **WHEN** the teacher saves 60 names
- **THEN** all 60 students are stored and shown in order

### Requirement: Clean pasted lines
The app SHALL remove blank lines, surrounding and repeated spaces, invisible characters and leading roll numbers from a pasted list. Commas and semicolons SHALL stay part of the name.

Source: REQ-011

#### Scenario: Messy list
- **WHEN** the teacher saves lines with blank rows, outer spaces, and the prefixes "3. " and "4" followed by a tab
- **THEN** the students have clean names without numbers, and there is no student for a blank row

#### Scenario: Columns copied from a spreadsheet
- **WHEN** the teacher pastes rows with the columns roll number, name and mark
- **THEN** only the names become students

#### Scenario: Family and given names in two columns
- **WHEN** the teacher pastes rows with family names in one column and given names in the next
- **THEN** each student has the joined full name

#### Scenario: Header inside a list
- **WHEN** the teacher saves a list in which a line between names reads like a column header
- **THEN** no name above that line is lost

### Requirement: Same name in different encodings
The app SHALL treat a name as the same when it differs only in how its accented letters are encoded or in its spacing.

Source: REQ-013, UNK-09

#### Scenario: Decomposed letters
- **GIVEN** a student was saved with composed accented letters
- **WHEN** the teacher saves a list with the same name in decomposed letters
- **THEN** it is the same student with the same history

### Requirement: Empty roster is refused
The app MUST NOT replace a roster with a list that contains no name.

Source: REQ-012

#### Scenario: Only blank lines
- **GIVEN** a class with students
- **WHEN** the teacher saves a list of spaces and blank lines
- **THEN** the class keeps its students and a message asks for at least one name

### Requirement: History survives a roster change
A student whose name is still in the new list SHALL keep all recorded history and the absent mark, whether the list was typed, imported or loaded as sample.

Source: REQ-013

#### Scenario: Save an edited list
- **GIVEN** a student has calls, points and a last perk
- **WHEN** the teacher saves a list that still contains the same name at another position
- **THEN** the student has the same calls, points and last perk

#### Scenario: Import a list
- **GIVEN** a student has calls and points
- **WHEN** the teacher imports a file with this name and a new one
- **THEN** the student keeps both, and the new student has no history

### Requirement: Students with the same name
The app SHALL store a name that appears twice as two separate students. When the list changes, students with the same name SHALL be matched in list order: the first keeps the first one's history, and so on. Surplus students SHALL be removed from the end.

Source: REQ-015, DEF-012

#### Scenario: Same name twice
- **WHEN** the teacher saves a list with the same name on two lines
- **THEN** two students exist, and marking one absent does not change the other

#### Scenario: One of two is removed
- **GIVEN** two students with the same name and different history
- **WHEN** the teacher saves the list with this name only once
- **THEN** the student who came first remains with their own history, and the question before saving shows the roll number of the other

### Requirement: Ask before students are removed
Before an action removes students from a class, the app SHALL ask the teacher, state how many are removed with their history, and list the first ones with roll number. Nothing SHALL change unless the teacher confirms. The app SHALL NOT ask when nobody is removed.

Source: DEF-005, OPT-002

#### Scenario: Decline
- **GIVEN** a class with students
- **WHEN** the teacher saves, imports or loads a list that leaves some of them out, and cancels
- **THEN** the class is unchanged

#### Scenario: Confirm
- **GIVEN** a class with students
- **WHEN** the teacher saves a list without one of them and confirms
- **THEN** that student is removed and the others keep their history

#### Scenario: Only additions
- **WHEN** the teacher saves the same list with one more name
- **THEN** it is saved without a question

### Requirement: Unsaved edits of the list are kept
During a visit, edits of a name list that are not saved SHALL survive closing the drawer and switching the class, and the app SHALL show that they are not saved. The app SHALL ask before an import or the sample replaces them.

Source: DEF-005, OPT-002

#### Scenario: Close the drawer
- **GIVEN** the teacher has pasted names without saving
- **WHEN** the drawer is closed and opened again
- **THEN** the pasted text is still there, marked as not saved

#### Scenario: Load the sample over unsaved edits
- **GIVEN** a class without students, and pasted names that are not saved
- **WHEN** the teacher loads the sample and cancels the question
- **THEN** the pasted text is still there

### Requirement: Load the sample names
The teacher SHALL be able to replace the roster of the active class with 35 invented sample names.

Source: REQ-017, DEC-008

#### Scenario: Load into an empty class
- **GIVEN** a class without students
- **WHEN** the teacher loads the sample names
- **THEN** the class has 35 students

### Requirement: Import a file with column headers
When a file names its columns, in Vietnamese or English, the app SHALL import only the student names and ignore other columns and rows above the headers. It SHALL accept commas, semicolons and tabs as separators, and join family and given names from separate columns.

Source: REQ-018, DEF-003, DEF-004, GAP-20

#### Scenario: Comma file with Vietnamese headers
- **WHEN** the teacher imports a file with the headers "STT,Họ và tên,Ngày sinh,Điểm" and one name in quotes
- **THEN** exactly the names become students, and the roster is saved

#### Scenario: Semicolon file with a code column
- **WHEN** the teacher imports a file with the headers "STT;Mã HS;Họ đệm;Tên;Lớp"
- **THEN** each student has the joined family and given name, without code or class

#### Scenario: English headers
- **WHEN** the teacher imports a file with the headers "Student Name,Email"
- **THEN** the names become students, without the header and the addresses

#### Scenario: School form with a title and a merged name header
- **WHEN** the file has title rows, and the header "Họ và tên" spans one column for family names and one for given names
- **THEN** each student has the joined name, also when given names repeat or have two words, and the title rows are ignored

### Requirement: Lines that are left out are shown first
Below a header, a line with text that gives no student SHALL be shown to the teacher before a list is saved or imported. When a list has a column of roll numbers and any are filled in, lines without a number SHALL be left out in this way. Nothing SHALL change unless the teacher confirms.

Source: DEF-005, REQ-018

#### Scenario: Totals and signatures below the list
- **WHEN** the teacher imports a numbered list with a line for the total below it
- **THEN** the question shows that line, and after confirmation it is not a student

#### Scenario: Student without a number
- **WHEN** a numbered list has a student whose number is missing, and the teacher cancels the question that shows this line
- **THEN** the class is unchanged

### Requirement: Import a file without column headers
When a file does not name its columns, the app SHALL take the names from the first column that holds names, and ignore numbers, codes and marks.

Source: REQ-019

#### Scenario: Tab-separated names and marks
- **WHEN** the teacher imports lines that hold a name, a tab and a mark
- **THEN** the names become the roster and the marks are ignored

#### Scenario: Plain text
- **WHEN** the teacher imports a text file with one name per line
- **THEN** each line becomes one student

### Requirement: Read files as Excel writes them
The app SHALL read files in UTF-8, with or without a byte-order mark, and in UTF-16 with one.

Source: REQ-018, UNK-09

#### Scenario: UTF-8 with a byte-order mark
- **WHEN** the teacher imports a UTF-8 file that starts with a byte-order mark
- **THEN** the names are correct and the first header is recognized

#### Scenario: Excel "Unicode text"
- **WHEN** the teacher imports a tab-separated UTF-16 file
- **THEN** the names are correct

### Requirement: Unusable file is refused
The app MUST NOT change the roster when a file holds no names, cannot be read as text, or has lost its Vietnamese letters. A message SHALL say what is wrong; for lost or unreadable letters it SHALL say how to save the file correctly.

Source: REQ-020

#### Scenario: Empty file
- **GIVEN** a class with students
- **WHEN** the teacher imports an empty file
- **THEN** the class is unchanged and a message says that the file has no names

#### Scenario: Letters lost in an old format
- **GIVEN** a class with students
- **WHEN** the teacher imports a file in which Vietnamese letters were replaced by question marks, or that is not text
- **THEN** the class is unchanged and a message advises the format "CSV UTF-8"

#### Scenario: File too large
- **WHEN** the teacher imports a file of more than 1 MB
- **THEN** the class is unchanged and a message says that the file is too large

#### Scenario: Class deleted while the file is read
- **GIVEN** the teacher has chosen a file
- **WHEN** another window deletes the class before the file has been read
- **THEN** no class is changed and a message says that the file was not imported

### Requirement: Names are shown as text
The app SHALL show names exactly as characters. Markup in a name MUST NOT be interpreted.

Source: REQ-014

#### Scenario: Markup in a name
- **WHEN** the teacher saves the name `<b>Lê An</b>` or a name with an image tag
- **THEN** the characters are visible as typed and no element is created from them

### Requirement: Names in the attendance list
The attendance list SHALL show each student with roll number and short name: the last two words of a name with three or more words, otherwise the whole name. When two students would look the same, it SHALL show their full names. Long names SHALL stay fully visible.

Source: REQ-016, GAP-01

#### Scenario: Short names
- **GIVEN** the students "Nguyễn Hoàng Bảo Long" and "Lê An"
- **WHEN** the attendance list is shown
- **THEN** it shows "Bảo Long" and "Lê An" with their roll numbers

#### Scenario: Same short name
- **GIVEN** the students "Nguyễn Bảo Long" and "Trần Bảo Long"
- **WHEN** the attendance list is shown
- **THEN** both are shown with their full names

#### Scenario: Narrow viewport
- **GIVEN** a class of 60 students, some with very long names, and a viewport of 320 px
- **WHEN** the class settings are shown
- **THEN** no name is cut off and nothing scrolls sideways

### Requirement: Mark a student absent
The teacher SHALL be able to mark each student absent or present with one action in the attendance list. The mark SHALL be visible, reported to assistive technology and saved, and the number of absent students SHALL be shown.

Source: REQ-023

#### Scenario: Mark two students
- **GIVEN** a class of 12 students who are all present
- **WHEN** the teacher marks two of them absent
- **THEN** both are struck through and reported as marked, and the count says 2 absent of 12

#### Scenario: Undo a mark
- **GIVEN** a student is marked absent
- **WHEN** the teacher uses the same control again
- **THEN** the student is present

### Requirement: Clear all absences
The teacher SHALL be able to mark every student of the active class present with one action.

Source: REQ-024

#### Scenario: Everyone present
- **GIVEN** two students are absent, and a student of another class is absent
- **WHEN** the teacher marks everyone present
- **THEN** nobody in the active class is absent, and the other class is unchanged

### Requirement: Absences stay until cleared
The app MUST NOT clear absences by itself, and its text SHALL say that they stay until the teacher clears them.

Source: DEC-007

#### Scenario: Next day
- **GIVEN** a student is marked absent
- **WHEN** the app is opened on the next day
- **THEN** the student is still marked absent

#### Scenario: Wording
- **WHEN** the attendance list is shown
- **THEN** its text says that marks stay until cleared and does not say "hôm nay"

### Requirement: Attendance keeps history
Marking a student absent or present MUST NOT change any other recorded data of the student.

Source: REQ-025

#### Scenario: Absent and present again
- **GIVEN** a student has calls, points and a last perk
- **WHEN** the student is marked absent and then present
- **THEN** calls, points and last perk are the same
