# local-persistence Specification

## MODIFIED Requirements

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
