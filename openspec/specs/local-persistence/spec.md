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
The app SHALL start with working defaults when no saved data exists. It SHALL also use the default for any single value that is missing or not allowed, and keep all other saved values.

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
