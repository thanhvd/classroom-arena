# Design

## Context

`nobodyLeftText` in `src/selection.ts` already tells three reasons apart: no students, all absent, all others called. The stage shows its text as a message and calls `openClassSettings`. The drawer is a new element each time it opens and puts the focus on its close button. See proposal.md for motivation and specs/ for behavior.

## Goals / Non-Goals

**Goals:**

- Text and place come from the same decision, so they cannot contradict each other.
- The settings button behaves as before.

**Non-Goals:**

- Links from other messages into the settings.
- Another order of the sections in the class tab.

## Decisions

### D1. The reason names the part of the class settings

`nobodyLeftPart` returns `roster`, `attendance` or `called`. The text is looked up by it, and the title of the part has the id `<part>-title`, as the sections already have. `openClassSettings` takes this id, and the drawer starts there instead of at its close button.

- *Read the reason from the text, or work it out again in the drawer:* two places could disagree after a change.
- *Reset directly from the stage:* shorter still, but it would need its own question, and the teacher would not see who is on the list.

### D2. The focus goes to the title of the part

A presenter remote is easily pressed twice. On the reset the second press would open the question, in the name list it would type a space. The titles take the focus but are no controls, and screen readers read them out. The next Tab leads to the reset. Space on a title would scroll the part out of view, so the drawer stops this for every title that has the focus.

### D3. The reset stands directly below its title

Above the explanation, not only above the names: on a phone held sideways 214 px are left for the content. The explanation then stands beside the names it is about.

### D4. The message moves down while the settings are open

On a stage messages float above the start button. Behind the open settings nobody can use that button, so the message takes its usual place at the lower edge. On a low screen it may also be as wide as the screen, which saves a line. With 125% text at 320 x 640 px it would otherwise lie on the reset for eight seconds.

### D5. The key is part of the picture of the button, not of its name

The text stands in small letters below "Bắt đầu", so the button is not wider than before with its text, also at 320 px with 125% text. It is hidden from assistive technology, which gets `aria-keyshortcuts="Space"`; the name stays "Bắt đầu". `@media (pointer: coarse)` leaves it out. On a low landscape screen, where the button has less than half of the width, it gets less padding, so that the key also fits in a wide font.

- *Beside the text:* does not fit at 320 px.

### D6. Another tab is another element

With the tab as its key the scrolling part of the drawer is made anew, and a new element starts at its top. No code has to reset a position.

## Risks / Trade-offs

- [An interactive whiteboard with a keyboard does not name the key] → The key works, and the wheel still names it.
- [On a phone held sideways with 125% text the message covers a part of the reset for some seconds] → It lets clicks through and disappears by itself.
