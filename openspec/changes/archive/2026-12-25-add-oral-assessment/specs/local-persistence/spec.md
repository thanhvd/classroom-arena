# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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
