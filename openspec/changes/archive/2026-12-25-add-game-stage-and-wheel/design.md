# Design

## Context

Change 3 left the draw as tested logic without a caller (its D8). This change adds the caller, one game, and the frame for nine more, which other people will write one at a time. Only the needs of the wheel are certain. The others are known from their descriptions (REQ-056 to REQ-065, REQ-069): simulations, story points at fixed shares of the turn, 1 to 3 winners, 60 students, and one game whose length depends on its simulation.

## Goals / Non-Goals

**Goals:**

- A game cannot leak a loop, choose a winner, or record anything, because it never gets the means to.
- Adding a game touches one new file and one line in a list.
- Turns can be tested in seconds against the shipped files.

**Non-Goals:**

- Base classes, a particle helper, a physics layer. The game that needs one adds it.
- Sound and voice. Change 8 can start them from the story points.
- Effects such as confetti or shaking.

## Decisions

### D1. A scene is a function of time

```ts
interface Game {
  id; title; tag; description; Icon
  swipeText?: string                              // a swipe starts a turn, with this first text
  prepare(players, winners, seconds): Scene       // everything random is decided here
}
interface Scene {
  seconds: number                                 // how long it really takes
  beats: { at; text; urgent? }[]                  // the first at 0, the last when all winners are visible
  draw(view: { ctx, width, height, color, fillText }, time): void
  label?(time): string                            // live text above the scene; without it the scene gets that room
}
```

The stage owns canvas, size, clock, texts, progress, start and end. The game only answers "what does it look like at second t".

| Need | Follows from the function of time |
|---|---|
| Cancel at any moment | The stage stops asking. The game holds no timer, listener or loop |
| Resize in the middle | Same time, new width and height |
| Agreement with the winners | `prepare` knows them before the first picture |
| Progress when a game is shorter or longer (GAP-06) | `seconds` is known from the start |
| Reduced motion (D5) | The stage asks only for the times of the beats |
| Tests | A picture at any time without waiting |

- *Games with their own loop and a "finished" callback:* each game would have to solve cancel, resize, background tabs and clean-up again, and could end on somebody else.
- *One component per game (DOM or SVG):* comfortable for the wheel, slow for 60 moving objects with labels, and it needs mount and unmount rules.

A simulation, such as the marble race, runs to its end inside `prepare` with a fixed time step, stores the positions, gives the winners the marbles that finish first, and sets `seconds` to the result. `draw` looks positions up.

The picture before the start is `prepare` without winners, drawn at time 0. It is also the first picture of every turn: at time 0 a picture depends only on the players, never on winners or chance. Games are never asked to show an empty class; the stage shows the reason instead.

### D2. How to add a game

1. Write `src/games/<name>.ts` with one exported `Game`. Its icon goes to `src/icons.tsx`.
2. Add it to `GAMES` in `src/games.ts`, in the order of the original. The list order gives the card number.
3. `src/games.test.ts` then checks the contract for it without further work: beats in order, the last one at least a second before the end, the same picture before and at the start, drawing without errors or invalid numbers for 1 to 60 students, 1 to 3 winners, all turn lengths and small and large canvases.
4. Add a unit test of its own that finds the winners in what is drawn at the end, as `src/games/wheel.test.ts` does.

Rules for `draw`: the canvas is cleared, without settings such as a clip or transparency from the picture before (the stage saves and restores them), and measured in CSS pixels; the result depends on nothing but the arguments; colors come from `color(name)`, which reads the variables of the active theme; a student is drawn in `color(player.color)` with text in `color('on-student')`. Nothing covers the canvas, so all of it can be used.

Text that turns, grows or shrinks is drawn with `view.fillText`. Letters at a new angle are expensive: 60 names took most of the time of a picture. The stage therefore draws each text once on a canvas of its own and copies it. A copy is 1.2 to 1.7 times as fine as the screen; when a zoom, a new size, theme or screen needs another one, it is made anew, at a different moment for each text. Measured with 60 students at 1920 x 1080 and a processor slowed down 6 times: 16.7 instead of 33 ms per picture with a graphics processor, 33 instead of 50 to 67 ms without.

- *One picture of the whole wheel:* about 64 MB on a fine screen to stay sharp at the closest zoom, and useless for other games.

### D3. A turn is one value

```ts
turn: null | { schoolClass, settings, designated, players, winners, scene, done }
```

`null` is an idle stage, `done: false` a running turn, `done: true` an open result. Class, settings and designation are those of the start, which settles Q-06. The state values are never changed in place, so holding them is enough.

One effect runs the animation loop while a turn is not done. Whatever ends the turn, the effect's clean-up cancels the frame in the same step, so there is no moment in which a canceled turn can still finish. A second effect cancels the turn when the active class is another one, for every cause.

- *A state machine library or a reducer:* three states.

### D4. Clock

Time advances per frame by the real difference, at most a quarter of a second. Browsers send no frames to hidden pages, so a turn stands still there and goes on where it was, and the class does not miss the end. It also stands still while the settings are open. Otherwise the result would open over a half-typed name list.

The cost: on a machine with fewer than four pictures per second a turn takes longer.

### D5. Reduced motion

The stage asks the scene only for the times of the beats, so a turn becomes a few still pictures. No game needs code for it, and none can forget it. The live name is left out before the last beat: a still picture stands for seconds, and the name beside it would look like the result. This is why the last beat must be the moment when all winners are visible.

### D6. The wheel

- **Stops:** for each winner a target angle inside the middle 60% of the sector, at a random place, so that it looks natural and is still clear with 60 sectors of 6 degrees. The turn is divided into equal parts, each with one second of standstill at the end. The angle is an exact function of time, so nothing accumulates.
- **Speed:** a short start, then a quadratic slow-down. The distance grows with the time, so the top speed is about the same for all lengths.
- **Pointer at the right:** the name at the pointer is horizontal and upright. It ticks when a sector edge passes.
- **Text:** each name gets the largest size that fits the length between hub and rim and the width of the sector at its inner end. Up to 20 students the short form is used, above it the given name; roll numbers make them unique. UNK-13 leaves the switch-over open; at 20 the short form is about as large as the given name at 35.
- **Zoom:** with 60 students a sector is about 25 px wide at 1280 x 720. The picture therefore moves up to 2.4 times closer to the pointer while the wheel slows down. The rest of the wheel leaves the picture then; the class has seen it whole before.
- **Earlier picks:** the closer picture left out the marked sectors in most turns with 2 or 3 of more than 35 students. The wheel therefore lists earlier picks in its upper left corner. Pointer, picked sector and neighbors form a wedge that opens to the right at half the height, so the corner is free in every size; the list is at most two lines high, because the last pick is at the pointer. Up to 20 students the whole wheel stays visible, and the marks are enough.
  - *Zooming out again at the end:* the name at the pointer would be small at the moment it matters.
- **Several winners:** one stop each. Several pointers would name students by chance at the start, and the class could not follow them.
- **Flashing:** the ten sector colors have nearly equal luminance, but white names, lines and marks do flash when they pass quickly. Computed over whole turns by the limit of WCAG 2.3.1 (more than three flashes a second on more than 25% of 341 x 256 px, averaged over 4 and 8 px): from 3 students on, 46 to 100% of the area. They are therefore drawn at 12% strength while more than two sectors pass per second, which keeps every change below the 0.1 that counts as a flash, and at full strength below one per second. Afterwards the highest share is 11%. Tests guard the strength and the brightness. This is a computation on the drawn pictures, not a certified test.

The live name is HTML above the canvas: sharp, wrapping, and in the font of the page. Its size depends on the length of the name, and its height is constant so that the wheel does not jump.

### D7. Layout

Rows: header, live name, scene, and a bar that holds the start button or the story text. They swap places, so the scene has the same size before and during a turn. On a low landscape screen the live name and the bar move beside the scene.

Messages float above the bar on the stage. Otherwise they would cover the start button on a phone for eight seconds after each recorded turn.

### D8. Recording

Order: take over newer data from other windows, show "recorded", then change the state. The existing check before each save then has nothing to refuse, because no other code runs in between. If the class is gone, nothing is recorded. Of the picked students only those still in the class are recorded, and the message names the others; a corrected name makes a new student, so this happens in one window too. This settles M2 of review 3 without a return value.

There is room for one message, and one press can have several outcomes. So the message is emptied first, and each further fact is added to it: lost data, who was recorded, who was not, and that nobody is left. Only "could not be saved" replaces "recorded" (D10 of add-class-roster). Long messages stay longer.

- *Report the refusal and keep the result open:* the teacher would have to press again for something the app can do itself.

### D9. Keys, focus and double clicks

- Space acts only when no control has the focus; otherwise it belongs to that control. The start button has the focus on an idle stage, so Space works there as in any page, and the key-up of the same press finds no button.
- The result puts the focus on the names, not on a button.
- The second half of a double click lands on whatever has replaced the control under the pointer. The existing guard now also covers lobby and stage, and starts again with every new state of the turn.
- A held Enter key repeats and would press whatever has the focus by then. The same guard drops the repeats, except in the name list. Two separate presses are two actions.

### D10. Tests

Playwright's own clock replaces time and animation frames from the outside, so a turn of 20 seconds takes about one, and the shipped files contain nothing for tests. The wheel's geometry is tested in unit tests through a recording canvas: they read the position and angle of each drawn name and look which one is at the pointer. A turn that lasts longer or shorter than the setting is tested in `src/turn.test.ts`, because the wheel always takes the length of the setting. In the browser the color of the picture at the pointer is compared with that of the student in the result.

## Risks / Trade-offs

- [The contract does not fit a later game] → It is small, and the stage is its only user. Checked on paper against all nine: each has a fixed list of story points, and none reacts to input during a turn.
- [Long simulations make the start slow] → They run once, before the first picture. The marble race has to measure it.
- [Names on a whole wheel with 60 students are small, 12 to 15 px at 1280 x 720] → The live name carries the reading from the back, and the picture moves closer before the stop.
- [Two neighbors on the wheel can have the same color when students between them are missing] → A light line separates sectors. The color stays that of the student (GAP-04).
- [Names are faint during most of the spin] → The live name shows who is at the pointer at any time, and the names are clear before each stop.
- [A move to a projector was tested only with an emulated pixel ratio] → The canvas listens to the standard media query for it.
- [The spin always goes the same way, whatever the direction of the swipe] → Accepted; REQ-067 asks only for a start.

## Migration Plan

Older data gets a turn length of 15 seconds. Going back to change 3 keeps the new field, because it does not touch what it does not know.
