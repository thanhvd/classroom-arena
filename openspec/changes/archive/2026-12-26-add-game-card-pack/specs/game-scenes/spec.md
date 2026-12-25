# Spec Delta

## ADDED Requirements

### Requirement: The class beside the closed pack
Before the start the card pack game SHALL show a closed pack with one star, and beside or below it the roll number of every student who can be called, in the color of the student and in the order of the list. Up to 12 students SHALL also have their short name below the number.

Source: REQ-059, GAP-01, GAP-04

#### Scenario: Before the start of the card pack game
- **GIVEN** 1, 2, 3, 12, 13, 35 or 60 students can be called
- **WHEN** the game is shown before the start, on any supported screen
- **THEN** each of them has one number inside the picture, none touches another one or the pack, all are equally strong, and there is no clue

### Requirement: Three levels of the pack
After the start the pack SHALL reach two and then three stars, each level with its own word, and then open with a ring of small stars. The levels SHALL be the same in every turn, whoever is drawn, and SHALL NOT be shown any more once the pack is open. No text SHALL connect a level with a student, or speak of money, luck or buying.

Source: REQ-059, DEC-002

#### Scenario: Levels of the pack
- **GIVEN** any number of students, any turn size and any turn length
- **WHEN** a turn runs
- **THEN** the pack has one, two and three stars in this order, it can be told without colors which level it has, and after it has opened neither stars nor words of a level are in the picture

### Requirement: One card for each drawn student
When the pack opens, one card for each drawn student SHALL appear, one below the other in the drawn order, with three closed clues. With two or three cards each SHALL have its place in the order on it. All cards SHALL be equally large and look alike.

Source: REQ-059, REQ-043

#### Scenario: Cards on many screens
- **GIVEN** 1 to 3 drawn of 35 or 60 students, also with equal or very long names, any supported screen from 320 px width and 100 or 150% text
- **WHEN** clues and names are shown
- **THEN** each card lies inside the picture, every text lies inside its field, no text covers another one, and nothing covers the numbers of the class

### Requirement: Clue of the roll number
The first clue SHALL say whether the roll number is odd or even. With more than 8 students it SHALL also name a range: the students who can be called are divided into two halves by their numbers, and the range goes from the lowest to the highest number of the half to which the student belongs.

Source: REQ-059

#### Scenario: Numbers with gaps
- **GIVEN** the students with the numbers 2, 3, 5, 8, 13, 21, 22, 30, 34 and 35 can be called
- **WHEN** the student with number 21 is drawn
- **THEN** the clue is "Số lẻ, từ 21 đến 35", and it fits the numbers 21 and 35

### Requirement: Clue of the family name
The second clue SHALL be the first word of the full name, in capital letters, so that two students with the same family name have equal clues however it was typed. For a student whose name has one word it SHALL say that the list has no family name. If this is so for all students who can be called, the clue SHALL be the number of letters of the name instead.

Source: REQ-059

#### Scenario: Names without a family name
- **GIVEN** the students "An", "Nguyễn Văn An" and "nguyễn thị bình"
- **WHEN** their second clues are compared
- **THEN** they are "Không ghi họ", "NGUYỄN" and "NGUYỄN"

#### Scenario: A class with given names only
- **GIVEN** the students "An", "Bình" and "Đạt"
- **WHEN** their second clues are compared
- **THEN** they are "2 chữ cái", "4 chữ cái" and "3 chữ cái"

### Requirement: Clue of the first letter
The third clue SHALL be the first letter of the given name, which is the last word of the name. A number or a single letter from A to H after the name, which tells equal names apart, SHALL NOT count as given name, but a single letter after "Văn" or "Thị" SHALL. Ă, Â, Đ, Ê, Ô, Ơ and Ư SHALL be letters of their own; tones SHALL NOT count.

Source: REQ-059

#### Scenario: Vietnamese letters
- **GIVEN** names that end in "Ánh", "Ân", "Ẩn", "Đạt", "Dũng", "Ý", "An 2" and "An B", and the names "Nguyễn Văn A" and "Trần Thị B", composed or decomposed
- **WHEN** their third clues are read
- **THEN** they are A, Â, Â, Đ, D, Y, A and A, and A and B

### Requirement: Counts that are true
Each open clue SHALL show how many of the students who can be called in this turn fit this clue and all clues before it on the same card. This number SHALL never be higher than the one before and never be 0. Two cards with equal clues SHALL show equal numbers.

Source: REQ-059, DEF-010

#### Scenario: Counts of whole classes
- **GIVEN** classes of 1 to 60 students, also with gaps in the numbers, equal names, names of one word and only one family name
- **WHEN** any of the students is drawn
- **THEN** each number equals the students that somebody counts by hand from the clues in the picture

### Requirement: The class can see who still fits
After each clue all numbers that fit no card any more SHALL become paler, before the count is shown, and stay so. The others SHALL keep their full strength. Until the last name is shown, a line of text SHALL explain it. No number SHALL move or change its size.

Source: REQ-059, DEC-011

#### Scenario: Strong and pale numbers
- **GIVEN** 1, 4, 12, 35 or 60 students and 1 to 3 drawn ones
- **WHEN** the count of a clue is shown
- **THEN** exactly the students who fit at least one card are strong, and with one card their number is the count

#### Scenario: Others who fit when the names are shown
- **GIVEN** a card whose clues fit three students
- **WHEN** the last name is shown and the other two become paler
- **THEN** the line that explains strong numbers is gone

### Requirement: Guessing before the names
After the third clue every card SHALL show "???" large with its clues below. Then the cards SHALL turn over one after the other in the drawn order and show roll number and full name, the last two words largest. The number of the student SHALL get a ring in the class. At the end all others SHALL be paler, and the last story text SHALL name the drawn students.

Source: REQ-059, MAP-01, REQ-043

#### Scenario: Three of sixty in the card pack
- **GIVEN** 60 students, a turn size of 3 and any turn length
- **WHEN** the names are shown
- **THEN** they are the students of the result in their order, one after the other, and each fits the clues of the card

#### Scenario: Any student can be on the card
- **GIVEN** 1, 2, 4 or 12 students and any of them drawn
- **WHEN** the turn has ended
- **THEN** the card shows this student, who alone has a ring

### Requirement: Honest texts of the card pack
The story texts SHALL say how many students are left when there is one card. When only one is left, or one for each of several cards, they SHALL say so, invite the class to check the next clue and to call the name, and SHALL NOT ask who it is. The texts SHALL NOT comment on a name, a family name or a letter.

Source: REQ-059, DEC-002

#### Scenario: One student is left early
- **GIVEN** a class in which the first or the second clue fits only one student, or a class of one student
- **WHEN** the turn goes on
- **THEN** the texts say that only one fits, and none of them says that somebody is still being looked for

#### Scenario: One student is left for each card
- **GIVEN** two or three cards, and a clue after which each of them fits only one student
- **WHEN** the turn goes on
- **THEN** the texts say so and invite the class to check; as long as only some cards are clear, they ask how many still fit

#### Scenario: The count stays the same
- **GIVEN** a clue that fits everybody who was left
- **WHEN** its count is shown
- **THEN** the text says that there are still as many

### Requirement: The card pack tells only what its clues say
Until a clue becomes visible, nothing MUST depend on the result. From then on pictures, sounds, texts and times MUST depend only on what the clues shown so far say, and not on who is drawn, until the next clue or a name becomes visible. A name MUST NOT have an effect before it is visible itself.

Source: MAP-01

#### Scenario: Two results with equal clues
- **GIVEN** two turns with the same students, turn size and length whose drawn students agree in the first one, two or three clues of every card
- **WHEN** their pictures, sounds and texts are compared
- **THEN** they are equal until the first clue in which they differ becomes visible, or until the first name if they agree in all of them

#### Scenario: Two results with different clues
- **GIVEN** two turns with the same students, turn size and length and any two results, also with 2 students
- **WHEN** their pictures, sounds and texts are compared
- **THEN** they are equal until the first clue becomes visible

### Requirement: Time to read the clues
A turn with the card pack SHALL last as long as the setting, however many students are drawn. From a clue to the next one, and from the third to the names, there SHALL be at least a second, more than for each level of the pack. Something SHALL change at least every 3 seconds. The last name SHALL stay for more than a second.

Source: REQ-096, GAP-06

#### Scenario: Each setting in the card pack game
- **WHEN** a turn runs with 8, 15 or 20 seconds and one to three students
- **THEN** it lasts 8, 15 or 20 seconds, and these distances are kept

### Requirement: The card pack can be heard and felt
With sound on, there SHALL be a sound when the pack opens and each time clues turn over. The picture SHALL shake and light up when the pack opens and light up with the last name, as strongly as the settings allow.

Source: REQ-088, REQ-095

#### Scenario: Sounds of the card pack
- **GIVEN** a turn with 35 students
- **WHEN** it runs
- **THEN** there are these sounds and no other ones besides those of the story texts and the result

### Requirement: The card pack does not flash
The card pack game MUST NOT flash more than three times a second on more than a quarter of any 10 degree field of view (WCAG 2.3.1). This SHALL hold for wide system fonts, too.

Source: DEC-011, REQ-095

#### Scenario: Whole turns of the card pack
- **GIVEN** 3, 4, 8, 12, 35 or 60 students, turns of 8, 15 and 20 seconds, on 16:9 and 4:3 screens, in both themes and with 100 or 150% text
- **WHEN** a turn with the strongest effects is measured
- **THEN** the largest share stays below a quarter

#### Scenario: Still pictures of the card pack
- **GIVEN** reduced motion is on
- **WHEN** a turn runs
- **THEN** each story text has one picture of its own that shows what it speaks of: the three levels, each clue with its count, the cards with "???", and each name
