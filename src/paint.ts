import type { Cue, Scene } from './games'

/** Shortest time in seconds from one shake, or one flash, to the next. */
const PAUSE = 1
const SHAKE_SECONDS = 0.45
/** Share of the smaller side of the picture. */
const SHAKE_WAY = 0.025
/** A larger picture moves no further than one of this size: a fine pattern would flash. */
const SHAKE_SIZE = 800
const FLASH_SECONDS = 0.4
const FLASH_ALPHA = 0.45

/** How strong the effects of a scene may be, from 0 to 1. */
export interface Strength {
  shake: number
  flash: number
}

/** The last shake or flash that has begun: its strength and the seconds since then. */
function lastEffect(cues: Cue[], kind: keyof Strength, time: number) {
  let [start, strength] = [-Infinity, 0]
  for (const cue of cues) {
    if (cue.at > time) break
    if (!cue[kind] || cue.at < start + PAUSE) continue
    start = cue.at
    strength = Math.min(cue[kind], 1)
  }
  return { strength, age: time - start }
}

/**
 * How far the picture is moved, as a share of its smaller side: out, a sixth as far to the other
 * side, and back. An edge passes a pixel at most once in each direction.
 */
export function shakeAt(cues: Cue[], time: number) {
  const { strength, age } = lastEffect(cues, 'shake', time)
  const share = age / SHAKE_SECONDS
  if (share >= 1) return 0
  // The highest value of the two factors is 0.61.
  return SHAKE_WAY * strength * ((1 - share) ** 2 * Math.sin(2 * Math.PI * share)) / 0.61
}

/** How strongly the picture is lit up, from 0 to 1. */
export function flashAt(cues: Cue[], time: number) {
  const { strength, age } = lastEffect(cues, 'flash', time)
  return FLASH_ALPHA * strength * Math.max(1 - age / FLASH_SECONDS, 0)
}

/** Returns a function that draws the scene at a time, sharply in the present size of the canvas. */
export function scenePainter(canvas: HTMLCanvasElement, scene: Scene) {
  const ctx = canvas.getContext('2d')!
  const style = getComputedStyle(canvas)
  const color = (name: string) => style.getPropertyValue(`--${name}`)
  const fillText = textCopier(ctx)
  const { cues = [] } = scene

  return (time: number, strength: Strength) => {
    const { clientWidth: width, clientHeight: height } = canvas
    if (width === 0 || height === 0) return
    const [pixelsX, pixelsY] = [width, height].map((size) => Math.round(size * devicePixelRatio))
    // Setting the size allocates new memory, so not for every picture.
    if (canvas.width !== pixelsX) canvas.width = pixelsX!
    if (canvas.height !== pixelsY) canvas.height = pixelsY!
    // Whatever a picture leaves behind, such as a clip or transparency, ends with it.
    ctx.save()
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
    ctx.clearRect(0, 0, width, height)
    ctx.save()
    const moved = shakeAt(cues, time) * strength.shake * Math.min(width, height, SHAKE_SIZE)
    // Always the same line, so that no edge passes a pixel more often than `shakeAt` says.
    ctx.translate(moved * 0.8, moved * 0.6)
    // From the style sheet, which limits it on small screens.
    scene.draw({ ctx, width, height, color, fillText, textScale: Number(color('scale')) }, time)
    ctx.restore()
    const light = flashAt(cues, time) * strength.flash
    if (light > 0) {
      ctx.globalCompositeOperation = 'source-atop' // not the empty parts of the canvas
      ctx.globalAlpha = light
      ctx.fillStyle = color('on-student')
      ctx.fillRect(0, 0, width, height)
    }
    ctx.restore()
  }
}

/**
 * Letters are expensive to draw at a new angle or scale each time. So each text is drawn once, and
 * again only when its style changes or it would be blurred, and then copied.
 */
function textCopier(ctx: CanvasRenderingContext2D) {
  interface Copy {
    shift: number
    style?: string
    draw?: (x: number, y: number) => void
  }
  const copies = new Map<string, Copy>()

  return (text: string, x: number, y: number, maxWidth?: number) => {
    const { a, b } = ctx.getTransform()
    let copy = copies.get(text)
    // Spread evenly from 0 to 1, so that a zoom does not need all new copies in the same picture.
    if (!copy) copies.set(text, (copy = { shift: (copies.size * 0.618) % 1 }))
    // 1.2 to 1.7 times as fine as the screen: sharp at any angle, and a zoom needs few new copies.
    const steps = Math.log2(Math.hypot(a, b)) * 2 + 0.5
    const scale = 2 ** ((Math.ceil(steps - copy.shift) + copy.shift) / 2)
    const { font, fillStyle, textAlign, textBaseline } = ctx
    const style = [scale, font, fillStyle, textAlign, textBaseline, maxWidth].join()
    if (copy.style !== style) {
      const box = ctx.measureText(text)
      const left = box.actualBoundingBoxLeft + 1
      const top = box.actualBoundingBoxAscent + 1
      const picture = document.createElement('canvas')
      picture.width = Math.ceil((left + box.actualBoundingBoxRight + 1) * scale)
      picture.height = Math.ceil((top + box.actualBoundingBoxDescent + 1) * scale)
      const to = picture.getContext('2d')!
      to.scale(scale, scale)
      Object.assign(to, { font, fillStyle, textAlign, textBaseline })
      to.fillText(text, left, top, maxWidth)
      const [width, height] = [picture.width / scale, picture.height / scale]
      copy.style = style
      copy.draw = (x, y) => ctx.drawImage(picture, x - left, y - top, width, height)
    }
    copy.draw!(x, y)
  }
}
