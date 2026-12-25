import type { Player, View } from '../games'

type Matrix = [number, number, number, number, number, number]
type Point = [number, number]

/** Something that was drawn: its points on the canvas, and the box around them with half the width of its line. */
export interface Drawn {
  kind: 'fill' | 'stroke' | 'text'
  text: string
  points: Point[]
  box: { left: number; top: number; right: number; bottom: number }
  color: unknown
  alpha: unknown
  width: number
}

/** For tests: a canvas that remembers where each text, box and outline was drawn, and every step. */
export function recorder(width: number, height: number, textScale = 1) {
  let matrix: Matrix = [1, 0, 0, 1, 0, 0]
  let settings: Record<string, unknown> = { font: '10px x', globalAlpha: 1, clipped: false }
  const saved: [Matrix, typeof settings][] = []
  /** `at` gives a point relative to the place of the text, `from` one relative to the origin. */
  const texts: { text: string; size: number; alpha: number; at: (x: number, y: number) => Point; from: (x: number, y: number) => Point; corners: Point[] }[] = []
  const boxes: { corners: Point[] }[] = []
  const outlines: { width: number; angle: number }[] = []
  const log: string[] = []
  const drawn: Drawn[] = []
  let path: Point[] = []

  const check = (name: string, values: unknown[]) => {
    log.push(`${name} ${values.join()}`)
    for (const value of values) {
      if (typeof value === 'number' && !Number.isFinite(value)) throw new Error(`draws at ${value}`)
    }
  }
  const multiply = ([a, b, c, d, e, f]: Matrix) => {
    const [A, B, C, D, E, F] = matrix
    matrix = [
      A * a + C * b, B * a + D * b, A * c + C * d, B * c + D * d, A * e + C * f + E, B * e + D * f + F,
    ]
  }
  const pointIn = ([a, b, c, d, e, f]: Matrix) => (x: number, y: number): Point => [
    a * x + c * y + e,
    b * x + d * y + f,
  ]
  const corners = (x: number, y: number, w: number, h: number) =>
    ([[x, y], [x + w, y], [x + w, y + h], [x, y + h]] as const).map((corner) => pointIn(matrix)(...corner))
  const fontSize = () => parseFloat(String(settings.font).match(/([\d.e-]+)px/)![1]!)
  // Wider than most letters of a real font.
  const measure = (text: string) => text.length * 0.65 * fontSize()

  const draw = (kind: Drawn['kind'], points: Point[], text = '') => {
    if (points.length === 0) throw new Error('draws a path of steps that this stand-in does not know')
    const width = kind === 'stroke' ? Number(settings.lineWidth) * Math.hypot(matrix[0], matrix[1]) : 0
    const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)]
    drawn.push({
      kind, text, points, width,
      box: {
        left: Math.min(...xs) - width / 2, top: Math.min(...ys) - width / 2,
        right: Math.max(...xs) + width / 2, bottom: Math.max(...ys) + width / 2,
      },
      color: settings[kind === 'stroke' ? 'strokeStyle' : 'fillStyle'],
      alpha: settings.globalAlpha,
    })
  }
  /** The control points of a curve are around it, so they are good enough for a box. */
  const through = (...values: number[]) => {
    for (let i = 0; i < values.length; i += 2) path.push(pointIn(matrix)(values[i]!, values[i + 1]!))
  }

  const methods: Record<string, (...values: any[]) => unknown> = {
    save: () => saved.push([matrix, { ...settings }]),
    restore: () => {
      if (saved.length === 0) throw new Error('restore without save')
      ;[matrix, settings] = saved.pop()!
    },
    setTransform: (...to: Matrix) => (matrix = to),
    translate: (x: number, y: number) => multiply([1, 0, 0, 1, x, y]),
    scale: (x: number, y: number) => multiply([x, 0, 0, y, 0, 0]),
    rotate: (angle: number) =>
      multiply([Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), 0, 0]),
    clip: () => (settings.clipped = true),
    beginPath: () => (path = []),
    moveTo: through,
    lineTo: through,
    quadraticCurveTo: through,
    bezierCurveTo: through,
    arc: (x: number, y: number, radius: number) => path.push(...corners(x - radius, y - radius, 2 * radius, 2 * radius)),
    ellipse: (x: number, y: number, a: number, b: number) => path.push(...corners(x - a, y - b, 2 * a, 2 * b)),
    rect: (x: number, y: number, w: number, h: number) => path.push(...corners(x, y, w, h)),
    roundRect: (x: number, y: number, w: number, h: number) => path.push(...corners(x, y, w, h)),
    fill: () => draw('fill', path),
    stroke: () => {
      outlines.push({ width: Number(settings.lineWidth), angle: Math.atan2(matrix[1], matrix[0]) })
      draw('stroke', path)
    },
    measureText: (text: string) => ({ width: measure(text) }),
    fillRect: (x: number, y: number, w: number, h: number) => {
      boxes.push({ corners: corners(x, y, w, h) })
      draw('fill', corners(x, y, w, h))
    },
    fillText(text: string, x: number, y: number) {
      const from = pointIn(matrix)
      const [size, length] = [fontSize(), measure(text)]
      const left = settings.textAlign === 'right' ? x - length : x
      texts.push({
        text,
        size,
        alpha: Number(settings.globalAlpha),
        from,
        at: (dx, dy) => from(x + dx, y + dy),
        corners: corners(left, y - size / 2, length, size),
      })
      draw('text', corners(settings.textAlign === 'center' ? x - length / 2 : left, y - size / 2, length, size), text)
    },
  }
  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (_, name: string) =>
      name in settings
        ? settings[name]
        : (...values: unknown[]) => (check(name, values), methods[name]?.(...values)),
    set: (_, name: string, value) => {
      check(name, [value])
      settings[name] = value
      return true
    },
  }) as unknown as CanvasRenderingContext2D

  const colors: string[] = []
  const view: View = {
    ctx,
    width,
    height,
    textScale,
    color: (name) => {
      colors.push(name)
      return name
    },
    fillText: (text, x, y, maxWidth) => ctx.fillText(text, x, y, maxWidth),
  }
  /** What can be seen, without whatever lies outside of the picture. */
  const seen = () =>
    drawn.filter(({ box }) => box.right > 0 && box.bottom > 0 && box.left < width && box.top < height)
  return { view, texts, boxes, outlines, colors, log, drawn, seen, open: () => saved.length }
}

/** For tests: random numbers from 0 to 1 that are the same on every computer. */
export function seededRandom(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
  }
}

/** `count` players with two-word given parts, such as "Nguyễn Văn An 7". */
export const somePlayers = (count: number, name = (i: number) => `Nguyễn Thị Khánh Phương${i}`): Player[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `s${i}`,
    number: i + 1,
    name: name(i),
    shortName: name(i).split(' ').slice(-2).join(' '),
    color: `student-${(i % 10) + 1}`,
  }))
