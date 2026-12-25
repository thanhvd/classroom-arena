# local-persistence Specification

## Purpose

Keeps the teacher's data on their own device without an account, recovers when that data cannot be read or written, and guarantees that nothing leaves the device.

## Requirements

### Requirement: Changes are saved automatically
The app SHALL save every change to stored data on the device at once, without a save button for settings. Saved data SHALL be present after a reload.

Source: REQ-101

#### Scenario: Reload keeps a setting
- **GIVEN** the teacher has changed a setting
- **WHEN** the page is reloaded
- **THEN** the changed setting is still active

### Requirement: Defaults when nothing is saved
The app SHALL start with working defaults when no saved data exists. It SHALL also use the default for any single value that is missing or not allowed, and keep all other saved values. Class data or question data with a wrong structure is not such a value; it makes the saved data unreadable.

Source: REQ-102

#### Scenario: First run
- **GIVEN** no saved data exists
- **WHEN** the app opens
- **THEN** it is ready to use with the default settings, and nothing is written until something changes

#### Scenario: One value is not allowed
- **GIVEN** saved data is readable but one setting has a value that is not allowed
- **WHEN** the app opens
- **THEN** that setting has its default and the other saved values are kept

### Requirement: Unreadable data does not stop the app
The app SHALL start with defaults when saved data cannot be read as a whole.

Source: REQ-103

#### Scenario: Damaged data
- **GIVEN** the saved data is not valid
- **WHEN** the app opens
- **THEN** it opens normally with the defaults

#### Scenario: Data from a newer version
- **GIVEN** the saved data was written by a newer version with an unknown format
- **WHEN** the app opens
- **THEN** it is handled like damaged data

#### Scenario: Class data with a wrong structure
- **GIVEN** the saved data is valid as a whole, but its classes or a student in them do not have the expected structure
- **WHEN** the app opens
- **THEN** it is handled like damaged data, and a copy with the class data is kept

#### Scenario: Question data with a wrong structure
- **GIVEN** the saved data is valid as a whole, but its questions are not a list, or one of them lacks a text field
- **WHEN** the app opens
- **THEN** it is handled like damaged data, and a copy with the questions and classes is kept

#### Scenario: Storage cannot be accessed
- **GIVEN** the browser denies access to its storage
- **WHEN** the app opens
- **THEN** it opens with the defaults and a message says that changes will not be kept

### Requirement: Unreadable data is kept as a copy
Before unreadable data can be overwritten, the app SHALL store an unchanged copy of it on the device and tell the teacher that saved data could not be read. An existing copy MUST NOT be overwritten.

Source: OPT-003

#### Scenario: Copy is made
- **GIVEN** the saved data is not valid
- **WHEN** the app opens and the teacher then changes a setting
- **THEN** the unreadable data still exists on the device as a copy, and a message has told the teacher about it

#### Scenario: A copy already exists
- **GIVEN** a copy from an earlier problem exists
- **WHEN** the app finds unreadable data again
- **THEN** the earlier copy is still there and the new data is also kept

### Requirement: Failed saves are reported
When a change cannot be saved, the app SHALL keep working with the change for the current visit and tell the teacher that it was not saved.

Source: UNK-08, API-009

#### Scenario: Storage is full
- **GIVEN** the device storage is full
- **WHEN** the teacher changes a setting
- **THEN** the setting takes effect and a message says that it could not be saved

#### Scenario: Another window saves after a failed save
- **GIVEN** a change could not be saved in this window
- **WHEN** another window saves newer data
- **THEN** this window shows the newer data and a message says that the unsaved change is gone

#### Scenario: Names after a failed save
- **GIVEN** a name list could not be saved in this window
- **WHEN** another window saves newer data
- **THEN** the names are still in the name list as an edit that is not saved

### Requirement: Nothing leaves the device
The app MUST NOT send stored data to any server, and MUST NOT contact any server other than the one that delivers the app itself.

Source: REQ-104, GAP-14

#### Scenario: Load and use
- **WHEN** the teacher opens the app, changes settings and reloads
- **THEN** every request goes to the app's own address and none contains stored data

### Requirement: Privacy bar
The lobby SHALL state in Vietnamese that data is kept only in this browser on this device.

Source: UI-003, GAP-18

#### Scenario: Read the privacy note
- **WHEN** the lobby is shown
- **THEN** the privacy note is visible without opening the settings

### Requirement: Windows follow each other
When the app is open in several tabs or windows of one browser, each SHALL take over what another one saves. Each SHALL keep its own active class while that class exists, and SHALL say so when another window has deleted it.

Source: REQ-101

#### Scenario: Change in another window
- **GIVEN** the app is open in two windows
- **WHEN** a class is added in one of them
- **THEN** the other one shows it without a reload, and a later change there keeps it

#### Scenario: Class switched in another window
- **GIVEN** the teacher is typing names in one window
- **WHEN** another window switches to a different class
- **THEN** the first window keeps its class, and typing goes on in the same field

#### Scenario: Active class deleted in another window
- **WHEN** another window deletes the class that is active here
- **THEN** a remaining class is shown and a message says why

### Requirement: No silent overwriting between windows
Before saving, a window SHALL check whether the saved data was changed by another window that it has not yet followed. In that case it MUST NOT overwrite that data. It SHALL show the newer data and tell the teacher that the last change was not made.

Source: REQ-101

#### Scenario: Change in a window that is out of date
- **GIVEN** another window has saved a new class and this one has not noticed it yet
- **WHEN** the teacher changes something in this window
- **THEN** the new class still exists and is shown, and a message asks to repeat the change

### Requirement: Data another window wrote in an unknown format is left alone
When another window saves data that this one cannot read, this window SHALL stop saving, leave the data unchanged and ask the teacher to reload.

Source: REQ-103, OPT-003

#### Scenario: Newer version in another window
- **GIVEN** the app is open in an older version, and a newer version has saved data in a newer format
- **WHEN** the teacher changes something in the older window
- **THEN** the newer data is unchanged and a message asks to reload the page

### Requirement: Drawer shows copies of unreadable data
While a copy of unreadable data exists on the device, the settings drawer SHALL say so and state for each copy when it was made.

Source: OPT-003

#### Scenario: Message was missed
- **GIVEN** the app has made a copy of unreadable data and its message has disappeared
- **WHEN** the teacher opens the settings drawer, also after a reload
- **THEN** the drawer says that a copy exists and when it was made

#### Scenario: No copy
- **GIVEN** no copy exists
- **WHEN** the teacher opens the settings drawer
- **THEN** it says nothing about copies

#### Scenario: Several copies
- **GIVEN** two copies exist
- **WHEN** the teacher opens the settings drawer
- **THEN** both are listed with their times, the newest first

#### Scenario: Two copies of one second
- **GIVEN** two copies were made in the same second
- **WHEN** the teacher looks at the list, or is asked before one is deleted
- **THEN** the times shown are different

#### Scenario: Entry the app did not write
- **GIVEN** the storage has an entry that is named like a copy but without a time
- **WHEN** the teacher opens the settings drawer
- **THEN** the drawer opens, lists the real copies, and leaves the entry alone

### Requirement: Emptied storage does not clear the open data
When another window deletes the saved data, this window SHALL keep the data that is open in it, and SHALL NOT count any of it as saved. The next change here SHALL save all of it, unless another window has saved newer data first.

Source: REQ-101, UNK-08

#### Scenario: Next change
- **GIVEN** a class with students is open, and the name list has edits that are not saved
- **WHEN** another window deletes all data of the app, and the teacher then marks a student absent
- **THEN** class, students and edits are still shown, and the class is stored again with its history and the mark

#### Scenario: Another window saves first
- **GIVEN** another window has deleted all data of the app
- **WHEN** another window saves data before anything changes here
- **THEN** this window shows that data, and a message says that changes that were not saved are gone

### Requirement: Download a copy of unreadable data
The teacher SHALL be able to get each copy as a file with its unchanged content. The copy on the device SHALL stay.

Source: OPT-003

#### Scenario: Download
- **GIVEN** a copy exists
- **WHEN** the teacher downloads it
- **THEN** the browser gets a text file with exactly the unreadable data, its name says when the copy was made, and no request leaves the page

### Requirement: Delete a copy of unreadable data
The teacher SHALL be able to delete each copy, because it can hold names of students. The app SHALL ask first and say that the copy cannot be brought back. Other copies and the current data MUST NOT change.

Source: OPT-003, REQ-104

#### Scenario: Delete one of two
- **GIVEN** two copies exist
- **WHEN** the teacher deletes the older one and confirms
- **THEN** only the newer one is left on the device and in the list, a message says so, and the current data is unchanged

#### Scenario: Cancel
- **WHEN** the teacher cancels the question
- **THEN** the copy is still there

#### Scenario: Last copy
- **WHEN** the only copy has been deleted
- **THEN** the drawer says nothing about copies any more, and the focus stays in the drawer
