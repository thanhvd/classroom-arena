# Design

## Context

A scene is a function of time that is prepared before the first picture (D1 of add-game-stage-and-wheel). A race is a process, in which each moment follows from the one before. See proposal.md for motivation and specs/ for behavior.

## Goals / Non-Goals

**Goals:**

- The race is real: nothing steers a marble to the finish.
- It cannot hang, whatever chance brings.
- The class can follow it from the back of the room.

**Non-Goals:**

- Correct physics. It has to look right for ten seconds.
- A course editor, or parts for other games to share. The next game that needs a simulation can take what it needs.

## Decisions

### D1. Simulate first, then give the marbles their owners

`runRace` lets anonymous marbles roll until as many have finished as students are to be picked. Then the drawn students get the marbles that finished first, in their order, and all others get the rest at random. So the race cannot favor anybody: when it runs, nobody owns a marble.

- *Steering a chosen marble to the finish:* visible, and hard to get right.
- *Simulating until the right one wins:* 60 attempts on average with 60 students.

The first picture may not depend on the draw, so the marbles stand there in the order of the list and then change places for 1.1 seconds. This is part of the game ("Các viên bi đang đổi chỗ…").

### D2. The simulation

Circles against discs and bars; a windmill is two turning bars. Fixed step of 1/120 s. A marble moves at most 0.11 of its diameter in a step, so it cannot pass a wall. Pieces are looked up by height, pairs of marbles are all compared: with 60 marbles that is cheaper than keeping a grid. Every second step is stored as two 32-bit numbers for each marble, about 2 MB with 60 marbles, and `draw` interpolates.

- *A physics library:* 80 KB and more, for circles and lines.

### D3. A course without traps

Gaps are wider than a marble, bars slope to the open side, and no two pieces form a pocket. That is enough: a nudge for marbles that rest too long was built, measured and removed, because it made races slower and helped nobody. In a crowd of 60 some wait up to 8 seconds in a queue at a side bar, behind the camera.

Two more safeguards. If a race is too long for the setting, there is one more, and the shorter is used. Four instead of two made the picture only 1.5% slower and doubled the waiting time. After 45 seconds of simulation nothing but the outer walls is solid, so all marbles fall to the finish: the loop ends in any case.

### D4. Suspense

Measured over many races, a marble that got away led for the rest of the race, alone in the picture for up to a fifth of the time. So a marble that is more than two diameters ahead of the fifth gets less gravity and more drag. This holds for all alike and does not look like braking. Since then the leader is more than six diameters ahead of the fifth for about 1% of a race, before for a third of it, and with 12 or more students the leader 3 seconds before the finish wins in 12 to 27% of the races.

Before the first finish the time runs at half the speed; doing it before each one cost too much time with three winners. After each finish the gate closes for 0.9 seconds: the places can be told apart, and those who wait have a new chance.

### D5. Length

The time of the simulation is stretched or compressed so that a turn takes as long as the setting, by at most 1.35. If that is not enough, the turn may be up to 3 seconds longer, and only then the race is shown even faster. With 8 seconds a turn usually takes 9 to 11. A small class with three winners sees a hurried race, because it has no crowd that finishes soon. Typical and highest speeds: 1.8 and 2.1 with 3 students, 1.9 and 2.3 with 5, 1.5 and 1.7 with 12. The texts "Về nhất" and "Về nhì" then stay for only 0.5 to 0.65 seconds; the board keeps the names.

### D6. Picture

- The camera follows the smoothed place of the leader. The mean looks as far ahead as back, which is possible because the whole race is known; so it neither lags nor jerks. On narrow screens it moves closer, until a marble is 25 px wide, and also follows sideways.
- On wide screens map and list stand beside the course and cover nothing. On narrow ones they lie over it and end above the finish line of the last picture.
- On tall screens the first picture begins above the marbles, with more wood, so that it ends where the random part of the course begins. Otherwise a turn would start with another picture than the one before it. Larger marbles would have the same effect, but on a 360 x 880 px phone the first row would then be cut off at both sides.
- Up to 12 students there is room for given names at the marbles.
- Below the finish line hangs the board. A marble that has finished rolls to its place there, and its name appears. The last pictures are therefore the result, without an extra scene.

### D7. Flashing

White rings and numbers were the main problem: with 60 students up to 97% of a field flashed too often, first while the marbles change places and then at the pegs. As on the wheel, white is now faint while it passes quickly. What counts is the speed over the screen, and the camera follows the leaders, so their numbers are clear more often than others. Behind the first rows lies wood that is about as bright as the marbles.

With three students, all of them picked, in 8 seconds, the light wood that scrolls past was the problem, because the race was shown at twice its speed. Slowing down only before the first finish made it slower.

The limit is 25%. The hardest class has four students, with three winners, 8 seconds, the light theme and 1920 x 1080 px: the largest share in 90 different races was 22%, and two were above 20%. With 3, 12, 35 and 60 students it was at most 19% in 114 turns, usually 8 to 15%. The browser tests demand less than 20%, and less than 25% with four students.

At exactly the time of a story text all numbers are clear. Only reduced motion asks for these times, and its pictures stand still.

## Risks / Trade-offs

- [In a class of 60 the numbers in the middle of the crowd cannot be read for the first seconds] → The list names the first five, and the numbers are clear before the start and at the gate.
- [The start costs time on a slow computer] → About 50 ms from the click with 60 students and 20 seconds on a Mac, up to 100 ms the first time; 210 to 290 ms with a processor slowed down six times.
- [On a phone in landscape the list has a text size of about 11 px] → The board and the story text carry the names. This screen is for the teacher, not for the class.
- [With a single student the race has no rival] → The turn still runs; the wheel has the same limit.
