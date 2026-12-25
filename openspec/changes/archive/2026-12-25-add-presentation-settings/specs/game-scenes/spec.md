# Spec Delta

## ADDED Requirements

### Requirement: The wheel can be heard and felt
With sound on, the wheel SHALL tick when sectors pass the pointer, at most 17 times a second, and slower as it slows down. At each stop the picture SHALL light up and shake once, as strongly as the settings allow, and be calm again within half a second.

Source: REQ-066, REQ-088, REQ-094

#### Scenario: Slowing down
- **GIVEN** 1, 12 or 60 students
- **WHEN** the wheel slows down and stands still
- **THEN** the ticks come further and further apart, each at the moment a sector passes, and none comes while it stands still

#### Scenario: Stop
- **WHEN** the wheel stops on a student
- **THEN** the picture lights up and shakes, and half a second later it stands still with the same student at the pointer
