import type { Beat, Cue, Game, Player, View } from '../games'
import { WheelIcon } from '../icons'
import { font, smooth } from './tools'

const CIRCLE = 2 * Math.PI
/** Share of a stop that the wheel stands still, by number of winners. At 8 seconds about 1 second. */
const REST = [0.15, 0.3, 0.375]
/**
 * How far the wheel still turns when the text asks who it will be, in whole turns. Drawn by chance, over a whole turn if
 * the spin is long enough, so that the class cannot learn how many sectors after the text the wheel stops.
 */
const REMAINING = [0.1, 1.1] as const
/** The earliest and the latest share of a spin for this text in short spins. */
const SLOW = [0.4, 0.6] as const
/** Above this many students a sector has room for the given name only. */
const MAX_SHORT_NAMES = 20
/**
 * How strong names, lines and marks are while they pass quickly: white that comes and goes would
 * flash (WCAG 2.3.1), but at this strength the brightness changes too little for that.
 */
export const FAINT = 0.12
/** Sectors per second at the pointer up to which they are clear, and from which they are faint. */
const CLEAR_RATE = 1
const FAINT_RATE = 2
/** Seconds between two ticks at least. Faster ones would be a hum. */
const TICK_PAUSE = 0.06
const ORDER = ['thứ nhất', 'thứ hai', 'thứ ba']

// Shares of the radius of the wheel.
const SECTORS = 0.94
const POINTER_TIP = 0.88
const NAME_OUTER = 0.85
const NAME_INNER = 0.18

export const wheel: Game = {
  id: 'wheel',
  title: 'Vòng quay gọi tên',
  tag: 'Kim chỉ là mời',
  description:
    'Mỗi em có một ô bằng nhau. Bấm nút hoặc vuốt cho vòng quay chạy; kim dừng ở ô nào thì mời em đó.',
  Icon: WheelIcon,
  swipeText: 'Cú vuốt đẹp! Vòng quay đang chạy…',

  prepare(players, winners, seconds) {
    const sector = CIRCLE / players.length
    const part = seconds / Math.max(winners.length, 1)
    const spin = part * (1 - (REST[winners.length - 1] ?? 0))
    const places = winners.map((winner) => players.indexOf(winner))

    // Angle 0 is at the pointer, on the right. Student i is there when the wheel has turned by -i
    // sectors. It stops well inside the sector, but not always in its middle.
    const stops = [0]
    for (const place of places) {
      const from = stops.at(-1)!
      const target = (-place + (Math.random() - 0.5) * 0.6) * sector
      // A longer spin goes further, so that the top speed stays about the same.
      const least = from + spin * 0.35 * CIRCLE
      stops.push(target + Math.ceil((least - target) / CIRCLE) * CIRCLE)
    }

    const spinAt = (time: number) => {
      const i = Math.min(Math.floor(time / part), winners.length - 1)
      return { i, share: Math.min((time - i * part) / spin, 1) }
    }
    const turnedAt = (time: number) => {
      if (winners.length === 0) return 0
      const { i, share } = spinAt(time)
      return stops[i]! + (stops[i + 1]! - stops[i]!) * travelled(share)
    }
    /** How far the pointer is into the wheel, in sectors; student i is from i - 0.5 to i + 0.5. */
    const pointerAt = (time: number) => mod(-turnedAt(time) / sector + 0.5, players.length) - 0.5

    /** With many students the picture moves closer to the pointer before the wheel stops. */
    const closest = Math.min(Math.max(players.length / 20, 1), 2.4)
    const zoomAt = (time: number) => {
      if (winners.length === 0) return 1
      const { i, share } = spinAt(time)
      const nearing = smooth((share - 0.4) / 0.5)
      const leaving = i > 0 ? 1 - smooth(share / 0.3) : 0
      return 1 + (closest - 1) * Math.max(nearing, leaving)
    }

    const strengthAt = (time: number) => {
      const passing = (turnedAt(time) - turnedAt(Math.max(time - 0.01, 0))) / 0.01 / sector
      const share = (passing - CLEAR_RATE) / (FAINT_RATE - CLEAR_RATE)
      return 1 - (1 - FAINT) * Math.min(Math.max(share, 0), 1)
    }

    const beats = winners.flatMap((winner, i): Beat[] => {
      const start = i * part
      const only = winners.length === 1
      const last = i === winners.length - 1
      const way = (stops[i + 1]! - stops[i]!) / CIRCLE
      const [most, least] = SLOW.map((share) => way * (1 - travelled(share))) as [number, number]
      const [low, high] = [Math.min(REMAINING[0], least), Math.min(REMAINING[1], most)]
      const asked = shareBefore((low + Math.random() * (high - low)) / way)
      const slow = { at: start + asked * spin, text: 'Chậm dần… Ai đây?', urgent: true }
      return [
        { at: start, text: only ? 'Vòng quay đang chạy…' : `Quay tìm em ${ORDER[i]}…` },
        ...(last ? [slow] : []),
        {
          at: start + spin,
          text: only ? `Kim dừng ở ${winner.name}!` : `Em ${ORDER[i]}: ${winner.name}!`,
        },
      ]
    })

    // A tick when an edge passes the pointer, and a jolt when the wheel stops.
    const passedAt = (time: number) => Math.floor(turnedAt(time) / sector + 0.5)
    const cues: Cue[] = winners.map((_, i) => ({ at: i * part + spin, shake: 0.8, flash: 0.6 }))
    const step = 0.005
    for (let at = step, last = 0; winners.length > 0 && at < seconds; at += step) {
      if (at - last < TICK_PAUSE || passedAt(at) === passedAt(at - step)) continue
      cues.push({ at, sound: 'tick' })
      last = at
    }
    cues.sort((a, b) => a.at - b.at)

    const texts = players.map(({ number, name, shortName }) =>
      players.length > MAX_SHORT_NAMES
        ? `${number}. ${name.split(' ').at(-1)}`
        : `${number}. ${shortName}`,
    )

    return {
      seconds,
      beats,
      cues,
      label(time) {
        const player = players[Math.floor(pointerAt(time) + 0.5)]!
        return `${player.number}. ${player.name}`
      },
      draw(view, time) {
        drawWheel(view, players, texts, {
          turned: turnedAt(time),
          pointer: pointerAt(time),
          zoom: zoomAt(time),
          strength: strengthAt(time),
          picked: places.filter((_, i) => time >= i * part + spin),
        })
        // The closer picture can leave out sectors that are already marked.
        if (closest > 1) drawEarlier(view, players, texts, places.slice(0, spinAt(time).i))
      },
    }
  },
}

/** Share of the time in which the wheel becomes faster. */
const START = 0.1
// Areas under a speed that rises evenly to 1 and then falls with the square of the rest.
const SLOWING = (1 - START) / 3
const WHOLE = START / 2 + SLOWING

/** Share of the way after a share of the time: a short start, then slower and slower. */
function travelled(share: number) {
  if (share < START) return (share * share) / (2 * START) / WHOLE
  return 1 - (SLOWING * ((1 - share) / (1 - START)) ** 3) / WHOLE
}

/** Share of the time after which this share of the way is left, while the wheel slows down. */
const shareBefore = (rest: number) => 1 - (1 - START) * Math.cbrt((rest * WHOLE) / SLOWING)

function mod(a: number, n: number) {
  return ((a % n) + n) % n
}

interface Look {
  turned: number
  /** See `pointerAt`. */
  pointer: number
  zoom: number
  /** Of names, lines and marks, from 0 to 1. */
  strength: number
  /** Places of the students that are marked. */
  picked: number[]
}

/** The pointer sticks out to the right. */
function place({ width, height }: View) {
  const radius = Math.max(Math.min(height / 2, width / 2.15) - 4, 1)
  return { radius, centerX: Math.min(width / 2, width - 4 - radius * 1.15) }
}

function drawWheel(view: View, players: Player[], texts: string[], look: Look) {
  const { ctx, height, color, fillText } = view
  const { turned, pointer, zoom, strength, picked } = look
  const { radius, centerX } = place(view)
  const sector = CIRCLE / players.length

  ctx.save()
  ctx.lineJoin = 'round'
  // Moves closer to the tip of the pointer, which stays where it is.
  ctx.translate(centerX + radius * POINTER_TIP, height / 2)
  ctx.scale(zoom, zoom)
  ctx.translate(-radius * POINTER_TIP, 0)

  disc(ctx, radius, color('board-frame'))

  ctx.save()
  ctx.rotate(turned)
  ctx.textAlign = 'right'
  ctx.textBaseline = 'middle'
  players.forEach((player, i) => {
    ctx.save()
    ctx.rotate(i * sector)
    sectorPath(ctx, radius * SECTORS, sector)
    ctx.fillStyle = color(player.color)
    ctx.fill()
    ctx.strokeStyle = color('on-student')
    ctx.lineWidth = Math.max(radius * 0.005, 1)
    ctx.globalAlpha = strength
    ctx.stroke()
    ctx.font = font(100)
    const length = ctx.measureText(texts[i]!).width / 100
    const size = textSize(length, sector, radius, view.textScale)
    ctx.font = font(size)
    ctx.fillStyle = color('on-student')
    // The limit matters for system fonts whose letters are wider in small sizes.
    fillText(texts[i]!, radius * NAME_OUTER, 0, length * size)
    ctx.restore()
  })
  for (const i of picked) {
    ctx.save()
    ctx.rotate(i * sector)
    // Clipped to the sector, so that the neighbors stay as they are.
    sectorPath(ctx, radius * SECTORS, sector)
    ctx.clip()
    ctx.strokeStyle = color('on-student')
    ctx.lineWidth = Math.min(radius * 0.05, sector * radius * 0.16)
    ctx.globalAlpha = strength
    ctx.stroke()
    ctx.restore()
  }
  ctx.restore()

  disc(ctx, radius * 0.14, color('board-frame'))
  disc(ctx, radius * 0.1, color('board'))
  ctx.restore()

  // The edge of a sector pushes the pointer aside for a moment.
  const sinceEdge = 0.5 - (pointer - Math.floor(pointer + 0.5))
  const push = players.length > 1 ? Math.max(1 - sinceEdge / 0.15, 0) : 0
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.translate(centerX + radius * 1.08, height / 2)
  ctx.rotate(-push * 0.25)
  ctx.beginPath()
  ctx.moveTo(radius * (POINTER_TIP - 1.08), 0)
  ctx.lineTo(radius * 0.06, -radius * 0.075)
  ctx.lineTo(radius * 0.06, radius * 0.075)
  ctx.closePath()
  ctx.fillStyle = color('pointer')
  ctx.strokeStyle = color('page')
  ctx.lineWidth = Math.max(radius * 0.015, 2)
  ctx.stroke()
  ctx.fill()
  ctx.restore()
}

/**
 * The students of the earlier stops, one below the other in the upper left corner. The pointer, the
 * sector at the pointer and its neighbors are a wedge that opens to the right at half the height.
 */
function drawEarlier(view: View, players: Player[], texts: string[], earlier: number[]) {
  const { ctx, color } = view
  const { radius, centerX } = place(view)
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.textBaseline = 'middle'
  earlier.forEach((i, row) => {
    const text = texts[i]!
    const line = Math.max(radius * 0.12, 16) * Math.min(view.textScale, 1.25) // two of 1.5 would reach the picked sector
    const [margin, padding] = [line * 0.2, line * 0.35]
    ctx.font = font(100)
    const length = ctx.measureText(text).width / 100
    const room = Math.max(centerX - 2 * (margin + padding), 1)
    const size = Math.min(line, room / length)
    ctx.font = font(size)
    const box = [margin, margin + row * line * 1.7, length * size + 2 * padding, line * 1.4] as const
    ctx.strokeStyle = color('on-student')
    ctx.lineWidth = margin
    ctx.strokeRect(...box)
    ctx.fillStyle = color(players[i]!.color)
    ctx.fillRect(...box)
    ctx.fillStyle = color('on-student')
    ctx.fillText(text, box[0] + padding, box[1] + line * 0.7, length * size)
  })
  ctx.restore()
}

/** The largest size at which a name fits its sector. `length` is its width at size 1. */
function textSize(length: number, sector: number, radius: number, textScale: number) {
  const outer = radius * NAME_OUTER
  const byLength = (outer - radius * NAME_INNER) / length
  // The inner end of the name is where the sector is narrowest. 1.15: letters with two accents.
  const slope = 2 * Math.tan(Math.min(sector / 2, 1))
  const byWidth = (slope * outer) / (1.15 + slope * length)
  return Math.min(byLength, byWidth, radius * 0.13 * textScale)
}

function sectorPath(ctx: CanvasRenderingContext2D, radius: number, sector: number) {
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.arc(0, 0, radius, -sector / 2, sector / 2)
  ctx.closePath()
}

function disc(ctx: CanvasRenderingContext2D, radius: number, fill: string) {
  ctx.beginPath()
  ctx.arc(0, 0, radius, 0, CIRCLE)
  ctx.fillStyle = fill
  ctx.fill()
}
