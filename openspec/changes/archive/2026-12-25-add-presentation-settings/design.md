# Design

## Context

A scene is a function of time, and the stage owns clock, canvas and clean-up (D1 of add-game-stage-and-wheel). Nine games will be written against that contract, each by somebody else. See proposal.md for motivation and specs/ for behavior.

## Goals / Non-Goals

**Goals:**

- A game gets sounds, voice, shaking, flashes, reduced motion and text size without code for them, and at most states moments.
- No game can break silence, privacy or the limit for flashing.
- Names cannot reach an online voice, by construction.

**Non-Goals:**

- Volume, music, a choice of voices, recorded sounds.
- A general effects library. Particles and similar are drawn by the game that needs them.

## Decisions

### D1. A scene lists moments, the stage acts

```ts
interface Cue { at: number; sound?: SoundName; shake?: number; flash?: number }   // shake and flash from 0 to 1
interface Scene { …; cues?: Cue[] }                                               // in order of time, after 0
interface View { …; textScale: number }                                           // 1, 1.25 or 1.5
```

| Effect | Without any code in the game | With one entry in `cues` |
|---|---|---|
| Sound | Each story text (another one if urgent), and the result | Further sounds by name |
| Voice | Opening with the title, names at the result | - |
| Shake, flash | - | Strength at a moment; the settings, the limit and the calm variants are the stage's work |
| Reduced motion | Still pictures at the story texts, no shake, no flash | - |
| Text size | Everything outside the picture | `view.textScale` for labels in the picture |

- *Functions such as `stage.play()` that a scene calls:* `draw` may run twice for one moment (resize, theme) or skip it, so sounds would double or get lost. Cancel would again be a matter for each game.
- *A flag "reduce flashing" for scenes:* each game would need its own calm variant. A game must not blink by itself; it asks for a flash.

### D2. Sound

`src/sound.ts` holds a table of short tones and one audio context. All tones of the moment go through one output node. `silence()` takes this node away, which ends everything that is playing or scheduled in the same step, however many tones there are.

The context is made when a game is opened, which is always an action of the teacher, and is asked again to run at each sound while it does not. Tones that wait for a context to start are replaced by the next one; otherwise all of them would be heard at once later. Every call is guarded: an error means no sound and nothing else.

### D3. Voice

`src/voice.ts` looks for the voice anew for each sentence and gives up without one. It never leaves the choice to the browser, which could take an online voice. Only `localService === true` counts. The list on the screen follows `voiceschanged` and is also read again when the settings open, because some browsers never send the event. A stop is asked for only while a sentence is being spoken, because some browsers drop a sentence that follows a needless stop.

Story texts are not spoken, because the last one names the winner before the result (decision 4 of the brief). Stopping cancels the sentence; after a pause it is not taken up again, because browsers resume unreliably.

### D4. Following a turn

`src/effects.ts` is the only place that joins turn, sound and voice. One effect depends on the turn's id and on whether it is done, so choosing a card or a grade does not repeat anything. Its clean-up silences both. As every end of a turn goes through this value, no caller has to remember it. Esc ends the turn with the `cancel` event of the dialog, because `close` comes a little later, and the names would be heard until then. While the turn runs, an inner effect plays what lies between the last picture and this one, each sound at most once per picture.

The settings drawer and a hidden page stop the turn's time already (D4 of add-game-stage-and-wheel), so nothing new starts there; what is still sounding is cut.

The answer clock plays its own tones. It goes on in a hidden tab, and so do its beeps.

### D5. Shake and flash belong to the painter

`src/paint.ts` moves the picture inside its canvas and lights it up after the game has drawn. Both follow from the time, so they need no state, stop with the turn, and can be tested.

- **Shake:** 0.45 s along one line, out, a sixth as far to the other side, and back; at most 2.5% of the smaller side of the picture and 20 px, because a longer way would take several edges of a fine pattern past one pixel. A pixel is passed by an edge once in each direction.
- **Flash:** white at up to 45% over what the game has drawn, not over the empty canvas; it fades within 0.4 s.
- **Limit:** a shake or a flash less than a second after the last one of its kind is left out. Together this makes at most three changes back and forth in a second, whatever a game asks for. A test also measures the pictures of a whole turn by the limits of WCAG 2.3.1; `e2e/flashes.ts` can do this for every game. Its field of view is a third of the viewport, not a fixed number of pixels: how large it is depends on the size and distance of the screen, not on its resolution.

- *Moving the element with CSS:* it would cover texts and controls, and would not be part of the measured picture.

### D6. Text size

The setting changes the text size of the root element, so everything in `rem` follows. Sizes that depend on the viewport are multiplied by `--scale`. The browser's own text size still counts, because the setting is a percentage of it.

Names on the wheel fill their sectors, so they are as large as the wheel. The stage therefore gives larger text the space around the texts and not that of the picture: paddings and the heights of header, start button and story text are in px and shrink with the scale, a story text gets one line, and the live name grows to 1.25 times at most. The picture keeps at least 95% of its height from 1280 x 720 px up, with and without the margin.

On screens up to 40rem wide or 30rem high there is no space to give, so the style sheet stops at 125%. It also shows the text about this in the settings, and the painter takes `textScale` from it, so there is one place that knows the limit.

With 125 or 150% on a screen up to 56rem high the cards of the result have one line each, and names are as large as leaves the cards in view. Beside a question only the question shrinks. Before it gets too small, very long names get smaller, and after the choice the cards are no longer shown, because the text above names the chosen one. They stay in the page: the chosen one has the focus.

- *CSS `zoom`:* everything grows alike, also frames and buttons, and 1280 x 720 becomes 853 x 480.

### D7. Margin

Two lengths, `--edge-x` and `--edge-y`, are 0 or 4.2% of the viewport. The body, the drawer, dialogs and messages keep this distance. A backdrop still covers the whole screen.

### D8. Reduced motion

`lessMotion()` in `src/turn.ts` is the only place that reads the two sources for a turn. In the style sheet each source has one rule with the same content.

## Risks / Trade-offs

- [A browser may call a voice local although its speech engine asks a server; this cannot be seen from a page] → Off by default. Android devices should be checked before the voice is recommended there.
- [Behind an open result, sound cannot be turned off; it has to be closed first] → The keys of the computer do it. The dialog has no room for a further control.
- [With the margin, 150%, two or three students, a chosen card and a grade, 2 to 3 lines of the question are left] → It scrolls. Without the margin there are at least three.
- [Tones were judged by measurement, not by ear in a classroom] → They are a table, easy to change.

## Migration Plan

Older data gets the defaults: sound on, voice off, 100%, no margin, shake 70, nothing reduced. Going back to change 7 keeps the new fields, because it does not touch what it does not know.
