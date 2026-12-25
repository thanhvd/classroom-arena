import { effect, useComputed } from '@preact/signals'
import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { useDropRestOfDoubleClick } from './doubleClick'
import { drawerOpener, openClassSettings } from './Drawer'
import { GAMES, type Game, type Scene } from './games'
import { BackIcon, PlayIcon } from './icons'
import { AppControls, CallableCount } from './Lobby'
import { addMessage, showMessage } from './messages'
import { scenePainter } from './paint'
import { Result } from './Result'
import { nobodyLeftPart, nobodyLeftText } from './selection'
import { addShortcut } from './shortcuts'
import { activeClass, appState } from './state'
import {
  beatAt, effectStrength, leaveStage, playersOf, recordTurn, shownTime, showsLabel, startTurn, turn, turnShare,
} from './turn'

/** Way of a finger or mouse, in pixels, that counts as a swipe. */
const SWIPE = 40

export function Stage({ game }: { game: Game }) {
  const { settings } = appState.value
  const current = activeClass()
  const running = turn.value
  const settingsButton = useRef<HTMLButtonElement>(null)
  const guard = useDropRestOfDoubleClick(running ?? 'idle')

  const players = running ? running.players : playersOf(current, settings)
  // Without a turn: the picture before the start.
  const scene =
    running?.scene ??
    (players.length > 0 ? game.prepare(players, [], settings.turnSeconds) : null)

  const start = (swiped?: boolean, say = showMessage) => {
    if (startTurn(swiped)) return
    const now = activeClass(appState.peek())
    openClassSettings(settingsButton.current!, `${nobodyLeftPart(now)}-title`)
    say(nobodyLeftText(now))
  }

  useLayoutEffect(
    () =>
      addShortcut(' ', (event) => {
        // Behind the settings or a result, Space may still scroll what is in front.
        if (drawerOpener.peek() || turn.peek()?.done) return
        event.preventDefault()
        start()
      }),
    [],
  )

  return (
    <div class="stage" {...guard}>
      <header class="stage-header">
        <button
          type="button"
          class="button back"
          aria-label="Đổi trò chơi"
          title="Đổi trò chơi"
          onClick={leaveStage}
        >
          <BackIcon />
          <span class="wide">Đổi trò chơi</span>
        </button>
        <div class="stage-title">
          <h1>
            {GAMES.indexOf(game) + 1}. {game.title}
          </h1>
          <p>
            {current.name} · <CallableCount />
          </p>
        </div>
        <div class="buttons">
          <AppControls settingsButton={settingsButton} />
        </div>
      </header>

      {scene?.label && (
        <LiveLabel
          label={scene.label}
          hint={game.swipeText ? 'Vuốt hoặc bấm phím cách để bắt đầu' : ''}
        />
      )}
      {scene ? (
        <Picture
          scene={scene}
          name={`${game.title}: ${players.length} em`}
          onSwipe={game.swipeText && !running ? () => start(true) : undefined}
        />
      ) : (
        <p class="nobody">{nobodyLeftText(current)}</p>
      )}
      <div class="stage-bar">
        {!running && <StartButton onStart={() => start()} />}
        <Banner />
      </div>
      <Progress />
      {running?.done && <Result turn={running} onNext={() => recordTurn() && start(false, addMessage)} />}
    </div>
  )
}

function StartButton({ onStart }: { onStart: () => void }) {
  const button = useRef<HTMLButtonElement>(null)
  // New on every idle stage. Has no effect behind the settings, which are inert.
  useLayoutEffect(() => button.current!.focus(), [])
  return (
    <button type="button" class="button primary start" aria-keyshortcuts="Space" ref={button} onClick={onStart}>
      <PlayIcon />
      <span>
        Bắt đầu
        <small aria-hidden="true">phím cách</small>
      </span>
    </button>
  )
}

/** Changes many times a second, so screen readers get the story texts and the result instead. */
function LiveLabel({ label, hint }: { label: (time: number) => string; hint: string }) {
  const text = !turn.value ? hint : showsLabel.value ? label(shownTime.value) : ''
  return (
    <p
      class={turn.value ? 'live' : 'live hint'}
      aria-hidden={turn.value !== null}
      style={`--length: ${text.length}`}
    >
      {text}
    </p>
  )
}

/** Always there, because screen readers announce changes only in an area they already know. */
function Banner() {
  const beat = useComputed(() => (turn.value ? beatAt(turn.value.scene, shownTime.value) : null))
  const text = beat.value?.text ?? ''
  return (
    <div role="status" class={`banner${beat.value?.urgent ? ' urgent' : ''}`} style={`--length: ${text.length}`}>
      {text}
    </div>
  )
}

function Progress() {
  return <div class="progress" style={`transform: scaleX(${turnShare.value})`} />
}

interface PictureProps {
  scene: Scene
  /** For screen readers. */
  name: string
  onSwipe?: () => void
}

function Picture({ scene, name, onSwipe }: PictureProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const pressed = useRef<{ x: number; y: number } | null>(null)
  const { theme, textSize } = appState.value.settings
  const [ratio, setRatio] = useState(devicePixelRatio)

  useLayoutEffect(() => {
    const paint = scenePainter(canvas.current!, scene)
    const stop = effect(() => paint(shownTime.value, effectStrength()))
    const observer = new ResizeObserver(() => paint(shownTime.peek(), effectStrength()))
    observer.observe(canvas.current!)
    return () => {
      stop()
      observer.disconnect()
    }
  }, [scene, theme, textSize, ratio])

  // A window moved to a projector can keep its size and still have other pixels.
  useLayoutEffect(() => {
    const same = matchMedia(`(resolution: ${ratio}dppx)`)
    const onChange = () => setRatio(devicePixelRatio)
    same.addEventListener('change', onChange)
    return () => same.removeEventListener('change', onChange)
  }, [ratio])

  return (
    <div class="picture">
      <canvas
        ref={canvas}
        role="img"
        aria-label={name}
        class={onSwipe && 'swipe'}
        onPointerDown={({ isPrimary, button, clientX: x, clientY: y }) => {
          pressed.current = isPrimary && button === 0 ? { x, y } : null
        }}
        onPointerMove={({ isPrimary, buttons, clientX, clientY }) => {
          if (!isPrimary || !pressed.current) return
          if (buttons === 0) pressed.current = null // released outside the picture
          else if (Math.hypot(clientX - pressed.current.x, clientY - pressed.current.y) >= SWIPE) {
            pressed.current = null
            onSwipe?.()
          }
        }}
        onPointerUp={() => (pressed.current = null)}
        onPointerCancel={() => (pressed.current = null)}
      />
    </div>
  )
}
