# Design

## Context

The race runs to its end without names before the turn starts, then the drawn students get the marbles that finished first (D1 of add-game-marble-race). So the draw is fair, but the class sees where each marble waits before the gate opens. Counted over thousands of races, the outer places and the first row won far too often. See proposal.md for motivation and specs/ for behavior.

## Goals / Non-Goals

**Goals:**

- What the class sees when the gate opens says little about the end.
- The race stays real, and the turn starts as quickly as before.

**Non-Goals:**

- A race in which the leader at half the way tells nothing. That would be no race.

## Decisions

### D1. The marbles jump out of the tray

At the opening every marble gets a random speed in any direction, and for 0.7 seconds of the simulation marbles do not push each other: they jump over each other, as they already do while they change places. Walls, pegs and a lid on the tray hold for them. This evens out rows and lanes together and costs no time: the most frequent place of 60 falls from 10.8 to about 1.8 times its fair share.

- *Choosing among several races by a wished place:* four races for each turn still left 82% to the front half, and took three times as long.
- *Braking those in front more strongly:* evens out well, but the crowd jams, and at 8 seconds the race would have to be shown at two to three times its speed.
- *Only the direction of the windmill:* 19 to 13% for the best place of 12, as the audit measured. It stays, because it makes left and right equal.
- *More pegs at the walls:* moves the advantage from the outer places to the middle.

### D2. The order in the simulation is shuffled

When two marbles wait at the closed finish, both cross it in the same step, and the one with the lower number was first. The numbers followed the places above the gate, which gave the left side 57 to 60% of the second places once the windmill no longer hid it.

### D3. The way that is left is drawn, not the time

The rest of the way at the text is spread evenly from 0.1 to 1.1 turns. Over a whole turn every student is equally likely, whatever the size of the class. In short spins the text would then come too early, so it never comes before 40% of a spin. At 8 seconds the range is therefore about half a turn, which leaves 15% for the best guess among 12. The moment follows from the way by the inverse of `travelled`.

- *Drawing the moment evenly:* the way that is left changes with the third power of the time, so small distances would be far more frequent.

### D4. The label moves up at the lower edge

As it already moves inward at the sides. Whoever is outside of the picture while it moves closer has no label, as before at the sides.

- *Keeping the students further away from the edge:* changes all turns of this game, and does not help while the picture moves closer.

## Risks / Trade-offs

- [For about half a second after the gate opens nobody can follow a single marble] → The class has just seen them change places, and the list names the first five.
- [Right after the jump the front has a better chance again] → This is the race, and there it can still change.
- [At 8 seconds the text of the wheel can come only 2 seconds before the stop] → Until now it was always 2.7 seconds; the text takes about a second to read.
