import type { Beat, Cue, Game, Player, View } from '../games'
import { SatelliteIcon } from '../icons'
import { drawSign, fit, fitText, font, shuffled, smooth } from './tools'

// Times are in seconds of the turn.

/** Seconds from the last greeting to the end of the turn. */
const REST = 1.4
/** Seconds after each round, in which the beam stands still and the last signals go out. */
const PAUSE = 0.25
/** Seconds in which the picture comes closer to the few that are left. */
const CLOSER = 0.5
/** Seconds in which the ray moves to a signal, also if it is the same one again. */
export const HOP = 0.3
/** Seconds in which the cloud comes or goes. */
const DRIFT = 0.3
/** So many signals are left after the second round, and at most so many after the first. */
const FEW = 4
const SOME = 10
/** From the foot of a pillar to the middle of its head, in radii of the head. */
const POST = 2.1

export const satellite: Game = {
  id: 'satellite',
  title: 'Vệ tinh gửi lời chào',
  tag: 'Rõ sóng là mời',
  description:
    'Vệ tinh nhỏ quét khắp lớp, giữ lại vài tín hiệu rồi dò cho thật rõ, dù mây hay bay ngang. Sóng của ai rõ 100% thì mời em đó.',
  Icon: SatelliteIcon,

  prepare(players, winners, seconds) {
    const count = players.length
    if (winners.length === 0) {
      return {
        seconds,
        beats: [{ at: 0, text: 'Cả lớp đã phát tín hiệu.' }],
        draw: (view) => drawSky(view, players, null, 0),
      }
    }
    const plan = planTurn(count, winners.length, seconds)
    const { times, tries, hellos } = plan
    // Chance decides who else is left. They stand in the order of the list, not of the result.
    const others = shuffled(players).filter((one) => !winners.includes(one))
    const few = players.filter((one) => winners.includes(one) || others.slice(0, FEW - winners.length).includes(one))
    const some = players.filter((one) => few.includes(one) || others.slice(0, plan.some - winners.length).includes(one))

    const names = winners.map(({ name, shortName }) => (winners.length === 1 ? name : shortName))
    const beats: Beat[] = [
      { at: 0, text: count > 1 ? `Vệ tinh quét ${count} tín hiệu của lớp…` : 'Vệ tinh quét tìm tín hiệu của lớp…' },
      {
        at: times.again,
        text: `${count === 1 ? 'Có một' : some.length < count ? `Còn ${some.length}` : `Đủ cả ${count}`} tín hiệu! Quét thêm một vòng…`,
      },
      {
        at: times.near,
        text: count === 1 ? 'Một tín hiệu! Dò cho thật rõ nào!' : `${count > FEW ? 'Còn' : 'Đủ cả'} ${few.length} tín hiệu! Dò sóng của ai đây?`,
      },
      ...tries.map(({ cut, peak }, i): Beat => ({
        at: cut, text: i > 0 ? `Lại có mây ở ${peak}%! Dò tiếp nào!` : `Rõ ${peak}% thì có mây! Dò lại nào!`, urgent: true,
      })),
    ]
    if (winners.length > 1) beats.push({ at: hellos[0]!, text: 'Rõ 100%! Chào xong, vệ tinh dò tiếp!' })
    beats.push({ at: hellos.at(-1)!, text: `Vệ tinh chào ${new Intl.ListFormat('vi').format(names)}!` })

    const cues: Cue[] = [
      ...tries.map(({ at }): Cue => ({ at: at + HOP, sound: 'tick' })),
      { at: plan.leaves[0]! + HOP, sound: 'tick' },
      { at: hellos.at(-1)!, flash: 0.4 },
    ]
    return { seconds, beats, cues, draw: (view, time) => drawSky(view, players, { plan, some, few, winners }, time) }
  },
}

interface Plan {
  /** The end of the first round, start and end of the second, the moment when only a few are left, and when they are near. */
  times: { once: number; again: number; twice: number; few: number; near: number }
  /** So many signals are left after the first round. */
  some: number
  /** Each time a cloud comes: when the ray leaves for which of the few, and when the cloud hides it at how many percent. */
  tries: { at: number; row: number; cut: number; peak: number }[]
  /** When the ray leaves for each drawn student. */
  leaves: number[]
  /** When it is at 100%. */
  hellos: number[]
}

/** Everything but who is drawn. The caller adds who is left, and to whom the ray goes when no cloud comes. */
export function planTurn(count: number, picks: number, seconds: number): Plan {
  const gap = 0.5 + 0.025 * seconds
  const hellos = Array.from({ length: picks }, (_, i) => seconds - REST - gap * (picks - 1 - i))
  const first = hellos[0]!
  const few = 0.9 + 0.3 * first
  const round = few / 2 - PAUSE
  const near = few + CLOSER
  const times = { once: round, again: round + PAUSE, twice: few - PAUSE, few, near }

  // How often a cloud comes is open, so that nobody knows whether this time it will be clear.
  // As few tries as possible without waiting too long for one, as many as one can follow.
  const least = Math.max(Math.ceil((first - near) / 4.1), 2)
  const most = Math.max(Math.floor((first - near) / (1 + 0.09 * (seconds - 8))), 2)
  const rounds = least + Math.floor(Math.random() * (most - least + 1))
  const lost = 0.25 + 0.0125 * seconds
  const lengths = Array.from({ length: rounds }, () => 1 + (1.2 / seconds) * (2 * Math.random() - 1))
  const unit = (first - near - rounds * HOP - (rounds - 1) * lost) / lengths.reduce((a, b) => a + b)
  let at = near
  const tries = lengths.slice(1).map((length) => {
    // Each time any of them, also the one before, just as at the end. So nothing can be learned from it.
    const one = { at, row: Math.floor(Math.random() * Math.min(count, FEW)), cut: at + HOP + length * unit, peak: 80 + Math.floor(Math.random() * 19) }
    at = one.cut + lost
    return one
  })
  return { times, some: Math.min(SOME, Math.ceil((count + Math.min(count, FEW)) / 2)), tries, leaves: [at, ...hellos.slice(0, -1).map((hello) => hello + 0.15)], hellos }
}

interface Turn {
  plan: Plan
  /** Who is left after the first and after the second round, in the order of the list. */
  some: Player[]
  few: Player[]
  winners: Player[]
}

const mix = (a: number, b: number, share: number) => a + (b - a) * share

/** What the ray does: from which of the few to which, how far it is, and how clear the signal is in percent. */
function rayAt({ plan: { tries, leaves, hellos }, few, winners }: Turn, time: number) {
  // Only here the result comes in.
  const all = [
    ...tries.map((one) => ({ ...one, called: false })),
    ...leaves.map((at, i) => ({ at, row: few.indexOf(winners[i]!), cut: hellos[i]!, peak: 100, called: true })),
  ]
  const now = all.filter(({ at }) => time >= at).length - 1
  if (now < 0) return null
  const { at, row, cut, peak, called } = all[now]!
  const share = (time - at - HOP) / (cut - at - HOP)
  // Reached is reached, also when the sum of two times is not exact. Story texts come at this moment.
  const reached = time > cut - 1e-9
  const next = all[now + 1]?.at ?? Infinity
  const clear = reached ? (called ? 100 : Math.round(peak * (1 - smooth((time - cut) / (next - cut)))))
    : share <= 0 ? 0 : Math.min(Math.round(peak * share * (2 - share)), peak - 1)
  return { from: all[now - 1]?.row, row, moved: smooth((time - at) / HOP), arrived: share >= 0, clear }
}

function drawSky(view: View, players: Player[], turn: Turn | null, time: number) {
  const { ctx, width, height, color, textScale } = view
  const label = Math.min(textScale, 1.25)
  const { band, disc, size, start, big, cells } = placesFor(players.length, width, height)
  const unit = Math.min(band, width * 0.25)
  const { once, again, twice, few: left, near } = turn?.plan.times ?? { once: 1, again: 1, twice: 2, few: 2, near: 3 }
  const hellos = turn?.plan.hellos ?? []
  const ray = turn && rayAt(turn, time)
  /** From 0 to 1 how near the few are. */
  const closer = smooth((time - left) / CLOSER)
  /** At the end all but the drawn ones are paler. */
  const pale = time >= (hellos.at(-1) ?? Infinity) ? 0.35 : 1

  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  // Beyond the edges, because the picture can shake.
  ctx.fillStyle = color('ink')
  ctx.fillRect(-30, -30, width + 60, height + 60)
  drawDisc()
  if (time < left) drawBeam()
  const dish = { x: width / 2, y: band * 0.36 + unit * 0.3 }
  if (ray) drawRay()
  // Those behind first, so that no pillar covers a number.
  players.map((player, i) => ({ player, ...start[i]!, i })).sort((a, b) => a.y - b.y || a.i - b.i).forEach(drawOne)
  if (turn && time > near - PAUSE) turn.few.forEach(drawName)
  drawSatellite(view, width / 2, band * 0.36, unit * 0.26, ray?.clear === 100)
  drawCloud()
  drawLog()
  drawWave()
  ctx.restore()

  function drawDisc() {
    // It grows with the few that stand on it, and its far edge stays below the satellite.
    const [a, b] = [disc.a * (1 + 0.4 * closer), disc.b * (1 + 0.4 * closer)]
    const { x } = disc
    const y = disc.y - disc.b + b
    ctx.fillStyle = color('water')
    ctx.strokeStyle = color('boost')
    ctx.lineWidth = Math.max(Math.min(width, height) * 0.006, 1.5)
    ctx.beginPath()
    ctx.ellipse(x, y, a, b, 0, 0, 2 * Math.PI)
    ctx.fill()
    // Paler when the names stand on it.
    ctx.globalAlpha = 1 - 0.75 * closer
    ctx.stroke()
    ctx.globalAlpha = 0.25
    ctx.lineWidth /= 2
    ctx.beginPath()
    for (const part of [1 / 3, 2 / 3]) {
      ctx.moveTo(x + a * part, y)
      ctx.ellipse(x, y, a * part, b * part, 0, 0, 2 * Math.PI)
    }
    ctx.moveTo(x - a, y)
    ctx.lineTo(x + a, y)
    ctx.moveTo(x, y - b)
    ctx.lineTo(x, y + b)
    ctx.stroke()
    ctx.globalAlpha = 1
  }

  /** The angle of the front edge, in rounds since the start. */
  function turned() {
    return Math.min(time / once, 1) + Math.min(Math.max((time - again) / (twice - again), 0), 1)
  }

  function drawBeam() {
    const front = turned() * 2 * Math.PI
    ctx.fillStyle = color('boost')
    ctx.globalAlpha = 0.13 * (1 - smooth((time - twice) / PAUSE))
    for (const wide of [0.9, 0.6, 0.3]) {
      ctx.beginPath()
      ctx.moveTo(disc.x, disc.y)
      for (let i = 0; i <= 12; i++) {
        const angle = front - (wide * i) / 12
        ctx.lineTo(disc.x + Math.cos(angle) * disc.a, disc.y + Math.sin(angle) * disc.b)
      }
      ctx.fill()
    }
    ctx.globalAlpha = 1
  }

  function drawRay() {
    const { from, row, moved } = ray!
    const to = cells[row]!
    const last = from === undefined ? { x: disc.x, y: disc.y } : cells[from]!
    const [x, y] = [mix(last.x, to.x, moved), mix(last.y, to.y, moved)]
    const across = Math.atan2(y - dish.y, x - dish.x) + Math.PI / 2
    ctx.fillStyle = color('beak')
    ctx.globalAlpha = 0.15 + 0.002 * ray!.clear
    ctx.beginPath()
    ctx.moveTo(dish.x, dish.y)
    for (const way of [-1, 1]) ctx.lineTo(x + Math.cos(across) * big * 1.4 * way, y + Math.sin(across) * big * 1.4 * way)
    ctx.fill()
    ctx.globalAlpha = 1
  }

  function drawOne({ player, x, y, i }: { player: Player; x: number; y: number; i: number }) {
    const row = turn?.few.indexOf(player) ?? -1
    if (row < 0) {
      // Goes out as soon as the front of the beam has passed, in the first or in the second round.
      const passed = turn ? (turn.some.includes(player) ? mix(again, twice, start[i]!.share) : once * start[i]!.share) : Infinity
      const gone = smooth((time - passed) / PAUSE)
      if (gone < 1) drawPillar(view, player, x, y, size, { post: POST * (1 - 0.5 * gone), alpha: 1 - gone, clear: 0 })
      return
    }
    const cell = cells[row]!
    const rank = turn!.winners.indexOf(player)
    const called = rank >= 0 && time >= hellos[rank]! - 1e-9
    drawPillar(view, player, mix(x, cell.x, closer), mix(y, cell.y + big * POST, closer), mix(size, big, closer), {
      post: POST, alpha: called ? 1 : pale, clear: called ? 100 : ray?.row === row ? ray.clear : 0,
    })
  }

  /** The name stands where the sign will be, so nothing moves or grows when it comes. */
  function drawName(player: Player, row: number) {
    const cell = cells[row]!
    const rank = turn!.winners.indexOf(player)
    const called = rank >= 0 && time >= hellos[rank]! - 1e-9
    const many = turn!.winners.length > 1
    const high = big * 2
    const y = cell.y + big * 0.1
    const inset = high * (many ? 0.75 : 0.25)
    const left = cell.x + big * 1.5
    ctx.font = font(100)
    const words = Math.min((ctx.measureText(player.shortName).width / 100) * high * 0.55, cell.right - left - inset - high * 0.2)
    if (called) {
      drawSign(view, player.shortName, left, y, inset + words + high * 0.2, high, inset)
      if (many) {
        ctx.font = font(high * 0.4)
        ctx.fillText(`${rank + 1}.`, left + inset * 0.55, y)
      }
    }
    ctx.textAlign = 'left'
    ctx.fillStyle = color('on-board')
    if (!called) {
      ctx.globalAlpha = pale * smooth((time - near + PAUSE) / PAUSE)
      fitText(ctx, player.shortName, left + inset, y, high * 0.55, words)
      ctx.globalAlpha = 1
    }
    if (called || (ray?.arrived && ray.row === row)) fitText(ctx, `Rõ ${called ? 100 : ray!.clear}%`, left + inset, cell.y + big * 1.75, big * 0.95, cell.right - left - inset)
    ctx.textAlign = 'center'
  }

  /** The cloud waits beside the satellite and comes between it and the signals. */
  function drawCloud() {
    const tries = turn?.plan.tries ?? []
    const near = tries.reduce((sum, { cut }, i) => {
      const next = tries[i + 1]?.at ?? turn!.plan.leaves[0]!
      return sum + smooth((time - cut + DRIFT) / DRIFT) - smooth((time - next) / DRIFT)
    }, 0)
    const [x, y, r] = [dish.x + unit * 0.4 * (1 - near), dish.y + unit * 0.14, unit * mix(0.1, 0.16, near)]
    ctx.fillStyle = color('on-board')
    ctx.beginPath()
    for (const [dx, dy, part] of [[-1.3, 0.25, 0.75], [-0.4, -0.35, 1], [0.6, -0.2, 0.9], [1.4, 0.3, 0.7]] as const) {
      ctx.moveTo(x + (dx + part) * r, y + dy * r)
      ctx.arc(x + dx * r, y + dy * r, part * r, 0, 2 * Math.PI)
    }
    ctx.rect(x - 1.3 * r, y, 2.7 * r, r)
    ctx.fill()
  }

  /** Top left: what has happened so far, for those who sit near. */
  function drawLog() {
    const box = drawBox(view, band * 0.06, band * 0.06, width * 0.3, band * 0.88)
    const lines = turn ? logOf(turn, players.length) : [{ at: 0, text: `Thấy ${players.length} tín hiệu` }]
    const line = box.high / 4.4
    ctx.textAlign = 'left'
    ctx.fillStyle = color('on-board')
    lines.filter(({ at }) => time >= at - 1e-9).slice(-4).forEach(({ text }, i, { length }) => {
      ctx.globalAlpha = i === length - 1 ? 1 : 0.7
      fitText(ctx, text, box.left + line * 0.4, box.top + line * (i + 0.7), line * 0.64 * label, box.wide - line * 0.8)
    })
    ctx.globalAlpha = 1
    ctx.textAlign = 'center'
  }

  /** Top right: the signal as the satellite receives it. The clearer it is, the calmer is the wave. */
  function drawWave() {
    const wide = width * 0.3
    const box = drawBox(view, width - band * 0.06 - wide, band * 0.06, wide, band * 0.88)
    const clear = ray?.clear ?? 0
    ctx.fillStyle = color('on-board')
    const text = ray?.arrived ? `Sóng rõ ${clear}%` : time <= 0 ? 'Chờ quét' : 'Đang tìm sóng'
    // One size for all texts, because the number changes all the time.
    ctx.font = font(100)
    ctx.font = font(Math.min(box.high * 0.17 * label, (wide * 90) / ctx.measureText('Đang tìm sóng').width))
    ctx.fillText(text, box.left + wide / 2, box.top + box.high * 0.2)
    ctx.strokeStyle = color('boost')
    ctx.lineWidth = Math.max(band * 0.02, 1.5)
    ctx.beginPath()
    for (let i = 0; i <= 80; i++) {
      const s = i / 80
      const noise = 0.45 * Math.sin(47 * s + 2 * time) + 0.35 * Math.sin(83 * s - 3 * time) + 0.2 * Math.sin(131 * s + time)
      const wave = mix(noise * 0.7, Math.sin(2 * Math.PI * (3 * s - 0.4 * time)), clear / 100)
      ctx.lineTo(box.left + wide * (0.06 + 0.88 * s), box.top + box.high * (0.65 - 0.24 * wave))
    }
    ctx.stroke()
  }
}

function logOf({ plan: { times, tries, leaves, hellos }, some, few, winners }: Turn, count: number) {
  const number = (row: number) => `số ${few[row]!.number}`
  return [
    { at: 0, text: `Thấy ${count} tín hiệu` },
    { at: times.again, text: `Vòng 1: còn ${some.length}` },
    { at: times.few, text: `Vòng 2: còn ${few.length}` },
    ...tries.flatMap(({ at, row, cut }) => [{ at: at + HOP, text: `Dò sóng ${number(row)}` }, { at: cut, text: 'Mây bay ngang' }]),
    ...winners.flatMap(({ number }, i) => [{ at: leaves[i]! + HOP, text: `Dò sóng số ${number}` }, { at: hellos[i]!, text: `Đã chào số ${number}` }]),
  ]
}

/** Where everything is. `size` and `big` are the radius of a head at the start and of one of the few. */
function placesFor(count: number, width: number, height: number) {
  const side = Math.min(width, height)
  const pad = side * 0.02
  const band = Math.min(height * 0.27, width * 0.4)
  const disc = { x: width / 2, y: (band + height) / 2, a: width * 0.485, b: (height - band) / 2 - pad }

  // Rows from the back to the front, each as long as the disc is wide there.
  let size = side * 0.075
  let rows: { y: number; half: number; room: number }[]
  for (; ; size *= 0.97) {
    const [top, bottom] = [band + size * (1.2 + POST), height - pad - size * 0.5]
    const many = Math.floor((bottom - top) / (size * 2.15)) + 1
    rows = Array.from({ length: Math.max(many, 1) }, (_, i) => {
      const y = many > 1 ? mix(top, bottom, i / (many - 1)) : (top + bottom) / 2
      const half = disc.a * Math.sqrt(Math.max(1 - ((y - disc.y) / disc.b) ** 2, 0)) * 0.96
      return { y, half, room: Math.floor((2 * half) / (size * 2.3)) }
    })
    if (rows.reduce((sum, { room }) => sum + room, 0) >= count) break
  }
  let [todo, room] = [count, rows.reduce((sum, { room }) => sum + room, 0)]
  const start = rows.flatMap((row, i) => {
    const inRow = Math.round((todo * row.room) / Math.max(room, 1))
    todo -= inRow
    room -= row.room
    const step = (2 * row.half) / inRow
    return Array.from({ length: inRow }, (_, j) => {
      const x = disc.x - row.half + step * (j + 0.5) + (i % 2 ? 1 : -1) * (step / 2 - size * 1.1) * 0.5
      const angle = Math.atan2((row.y - disc.y) / disc.b, (x - disc.x) / disc.a) / (2 * Math.PI)
      return { x, y: row.y, /** Of a round of the beam. */ share: (angle + 1) % 1 }
    })
  })

  const few = Math.min(count, FEW)
  const [wide, high] = [width - 2 * pad, height - pad - band]
  const best = fit(few, wide, high, 11, 3.9)
  const big = Math.min(best.size, side * 0.1)
  const cells = Array.from({ length: few }, (_, i) => {
    const row = Math.floor(i / best.cols)
    const inRow = Math.min(best.cols, few - row * best.cols)
    const cellWide = wide / best.cols
    const middle = width / 2 + cellWide * ((i % best.cols) - (inRow - 1) / 2)
    return {
      /** The middle of the head. */
      x: middle - Math.min(cellWide / 2 - big * 1.3, big * 4),
      y: band + (high / best.rows) * (row + 0.5) - big * 0.75,
      /** As far as the name may go. */
      right: middle + cellWide / 2 - pad / 2,
    }
  })
  return { band, disc, size, start, big, cells }
}

/** A dark sign for small texts. */
function drawBox({ ctx, color }: View, left: number, top: number, wide: number, high: number) {
  ctx.fillStyle = color('board')
  ctx.beginPath()
  ctx.roundRect(left, top, wide, high, high * 0.08)
  ctx.fill()
  return { left, top, wide, high }
}

/** The signal of a student: a pillar with the number in its head. A ring around it shows how clear the signal is. */
function drawPillar({ ctx, color, fillText }: View, player: Player, x: number, y: number, size: number, { post, alpha, clear }: {
  post: number
  alpha: number
  clear: number
}) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 20, size / 20)
  ctx.globalAlpha = alpha
  ctx.strokeStyle = color(player.color)
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.ellipse(0, 0, 14, 5, 0, 0, 2 * Math.PI)
  ctx.stroke()
  ctx.lineWidth = 7
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(0, -20 * post)
  ctx.stroke()
  ctx.fillStyle = color(player.color)
  ctx.beginPath()
  ctx.arc(0, -20 * post, 20, 0, 2 * Math.PI)
  ctx.fill()
  if (clear > 0) {
    ctx.strokeStyle = color('beak')
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.arc(0, -20 * post, 23, -Math.PI / 2, (clear / 50 - 0.5) * Math.PI)
    ctx.stroke()
  }
  ctx.fillStyle = color('on-student')
  ctx.font = font(23, 800)
  fillText(String(player.number), 0, -20 * post + 1)
  ctx.restore()
}

/** `size` is half of its height without the dish. It smiles when a signal is clear. */
function drawSatellite({ ctx, color }: View, x: number, y: number, size: number, glad: boolean) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 20, size / 20)
  ctx.strokeStyle = color('rock')
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(-26, 0)
  ctx.lineTo(26, 0)
  ctx.moveTo(0, 14)
  ctx.lineTo(0, 24)
  ctx.stroke()
  // Two wings that catch the sun, and the dish.
  ctx.fillStyle = color('student-1')
  for (const left of [-52, 24]) {
    ctx.beginPath()
    ctx.roundRect(left, -11, 28, 22, 3)
    ctx.fill()
  }
  ctx.fillStyle = color('rock')
  ctx.beginPath()
  ctx.moveTo(-13, 26)
  ctx.quadraticCurveTo(0, 12, 13, 26)
  ctx.fill()
  ctx.fillStyle = color('on-board')
  ctx.beginPath()
  ctx.roundRect(-18, -17, 36, 33, 9)
  ctx.fill()
  ctx.fillStyle = color('ink')
  ctx.beginPath()
  for (const way of [-1, 1]) {
    ctx.moveTo(way * 7 + 2.6, -4)
    ctx.arc(way * 7, -4, 2.6, 0, 2 * Math.PI)
  }
  ctx.fill()
  ctx.strokeStyle = color('ink')
  ctx.lineWidth = 2.2
  ctx.beginPath()
  ctx.moveTo(-6, 5)
  ctx.quadraticCurveTo(0, glad ? 13 : 7, 6, 5)
  ctx.stroke()
  ctx.restore()
}
