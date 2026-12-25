import type { Beat, Cue, Game, Player, View } from '../games'
import { SignalIcon } from '../icons'
import { drawSign, fitText, font, shuffled, smooth } from './tools'

// Times are in seconds of the turn.

/** Seconds from the last landing of the butterfly to the end of the turn. */
const REST = 1.4
/** Seconds in which the butterfly flies to somebody to sit down. */
export const FLY = 0.4
/** Seconds in which a statue wobbles. */
const WOBBLE = 0.7
/** So many stay before the line. */
const STAY = 4
/** Up to this many students there is room for names on the way. */
const MAX_NAMES = 12

const SIGNALS = {
  ready: { word: 'SẴN SÀNG' },
  go: { word: 'ĐI NÀO', tint: 'student-4' },
  wait: { word: 'KHOAN…', tint: 'student-2' },
  stop: { word: 'ĐỨNG IM', tint: 'bumper' },
}

export const statues: Game = {
  id: 'statues',
  title: 'Đèn đỏ hóa tượng',
  tag: 'Bướm đậu là mời',
  description:
    'Đèn xanh thì cả lớp bước đi, đèn đỏ thì ai cũng đứng im như tượng. Rồi một chú bướm bay tới, đậu lên vai ai thì mời em đó.',
  Icon: SignalIcon,

  prepare(players, winners, seconds) {
    if (winners.length === 0) {
      return {
        seconds,
        beats: [{ at: 0, text: 'Cả lớp đã đứng ở vạch xuất phát.' }],
        draw: (view) => drawField(view, players, null, 0),
      }
    }
    const many = players.length > STAY
    const plan = planTurn(players.length, winners.length, seconds)
    const { times, landings, stops } = plan
    // Chance decides who else stays before the line. They stand in the order of the list, not of the result.
    const others = shuffled(players).filter((one) => !winners.includes(one)).slice(0, STAY - winners.length)
    const four = players.filter((one) => winners.includes(one) || others.includes(one))

    const names = winners.map(({ name, shortName }) => (winners.length === 1 ? name : shortName))
    const beats: Beat[] = [
      { at: 0, text: 'Sẵn sàng… Đèn xanh là đi nhé!' },
      { at: times.wait, text: 'Khoan… đi chậm lại nào!' },
      { at: times.red, text: 'Đèn đỏ! Cả lớp hóa tượng!', urgent: true },
      { at: times.again, text: many ? 'Đèn xanh! Qua vạch là xong!' : 'Đèn xanh! Tiến tới gần vạch nào!' },
      { at: times.stop, text: many ? `Còn ${STAY} bức tượng! Bướm đậu lên vai ai đây?` : 'Đèn đỏ! Bướm đậu lên vai ai đây?', urgent: true },
    ]
    if (winners.length > 1) beats.push({ at: landings[0]!, text: 'Hì hì, nhột quá! Bướm còn bay tiếp!' })
    beats.push({ at: landings.at(-1)!, text: `Hì hì! Bướm mời ${new Intl.ListFormat('vi').format(names)}!` })

    const cues: Cue[] = [
      { at: times.go, sound: 'tick' },
      // The first stop comes with a story text, which has a sound of its own.
      ...stops.slice(1).map(({ at }): Cue => ({ at, sound: 'tick' })),
      ...landings.map((at, i): Cue => ({ at, sound: 'giggle', ...(i === landings.length - 1 && { flash: 0.4 }) })),
    ]
    return { seconds, beats, cues, draw: (view, time) => drawField(view, players, { plan, four, winners }, time) }
  },
}

interface Plan {
  /** When the sign says go, wait, stop, go and stop. */
  times: { go: number; wait: number; red: number; again: number; stop: number }
  /** When the butterfly sits down on each drawn student. */
  landings: number[]
  /** When the light reaches one of the four, counted from the top. */
  stops: { at: number; row: number }[]
  /** Seconds from one stop to the next. */
  hop: number
  students: {
    /** Share of the way that is free until the first stop. */
    walk: number
    /** Share of the second go after which the student has arrived. */
    pace: number
    /** Angle of each arm above the shoulder while standing still. */
    arms: [number, number]
  }[]
}

/** Everything but who is drawn. The caller adds who stays before the line, and on whom the butterfly sits down. */
export function planTurn(count: number, picks: number, seconds: number): Plan {
  const last = seconds - REST
  const landings = Array.from({ length: picks }, (_, i) => last - (0.5 + 0.025 * seconds) * (picks - 1 - i))
  const first = landings[0]!
  const times = { go: 0.05 * seconds, wait: 0.2 * first, red: 0.32 * first, again: 0.44 * first, stop: 0.62 * first }

  // From one end to the other, then to any of the others as long as there is time.
  const rows = Math.min(count, STAY)
  const free = first - FLY - times.stop
  const visits = Math.max(rows, Math.round(free / 0.75))
  const down = Math.random() < 0.5
  const lengths = Array.from({ length: visits }, () => 0.8 + 0.4 * Math.random())
  const unit = free / lengths.reduce((a, b) => a + b)
  let [at, row] = [times.stop, 0]
  const stops = lengths.map((length, i) => {
    if (i < rows) row = down ? i : rows - 1 - i
    else if (rows > 1) row = (row + 1 + Math.floor(Math.random() * (rows - 1))) % rows
    const stop = { at, row }
    at += length * unit
    return stop
  })

  const pose = () => (Math.random() < 0.75 ? 0.5 + 0.8 * Math.random() : -0.5)
  const students = Array.from({ length: count }, () => ({
    walk: 0.5 + 0.5 * Math.random(), pace: 0.7 + 0.3 * Math.random(), arms: [pose(), pose()] as [number, number],
  }))
  return { times, landings, stops, hop: Math.min(FLY, (0.6 * free) / visits), students }
}

interface Turn {
  plan: Plan
  /** Those who stay before the line, from the top. */
  four: Player[]
  winners: Player[]
}

const mix = (a: number, b: number, share: number) => a + (b - a) * share

function drawField(view: View, players: Player[], turn: Turn | null, time: number) {
  const { ctx, width, height, color, textScale } = view
  const count = players.length
  const label = Math.min(textScale, 1.25)
  const named = count <= MAX_NAMES
  const { pad, line, size, start, pitch, limit, crowd, caption, sign, big, statueX, rowY, high } = placesFor(count, width, height, label)
  const picks = turn?.winners.length ?? 1
  const { go, wait, red, again, stop } = turn?.plan.times ?? { go: 1, wait: 2, red: 3, again: 4, stop: 5 }
  const landings = turn?.plan.landings ?? []
  /** At the end all but the drawn ones are paler. */
  const pale = time >= (landings.at(-1) ?? Infinity) ? 0.35 : 1
  /** In a large class less than two students a second pass the same spot, or their numbers would flash. */
  const way = Math.min(limit, named ? Infinity : 1.6 * pitch * (red - go))
  /** From 0 to 1 how much the class is walking. */
  const walking = smooth((time - go) / 0.15) - smooth((time - red) / 0.15 + 1) + smooth((time - again) / 0.15) - smooth((time - stop) / 0.15 + 1)
  /** White text that passes quickly flashes. So names are fainter on the way, and numbers when a large class runs across the line. */
  const strength = { name: 1 - 0.3 * walking, number: named || time < again ? 1 : 1 - 0.85 * walking }

  ctx.save()
  ctx.lineCap = 'round'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  // Beyond the edges, because the picture can shake.
  ctx.fillStyle = color('water')
  ctx.fillRect(-30, -30, width + 60, height + 60)
  ctx.fillStyle = color('board')
  ctx.fillRect(line, -30, width - line + 30, height + 60)
  // A little lighter, nearer to the colors of the students: otherwise a large class flashes when it runs.
  ctx.fillStyle = color('on-board')
  ctx.globalAlpha = 0.1
  ctx.fillRect(-30, -30, line + 30, height + 60)
  ctx.globalAlpha = 0.15
  ctx.fillRect(line, -30, width - line + 30, height + 60)
  ctx.globalAlpha = 1
  ctx.fillStyle = color('on-board')
  const dash = height / 24
  for (let i = 0; i < 24; i += 2) ctx.fillRect(line - big * 0.05, dash * (i + 0.5), big * 0.1, dash)

  const butterfly = butterflyAt()
  if (butterfly) drawLight(butterfly.lightY)
  const places = placesNow()
  // The four are larger, so they pass in front of the others.
  for (const inFront of [false, true]) {
    players.forEach((player, i) => {
      if (inFront === (time >= again && turn!.four.includes(player))) drawOne(player, i)
    })
  }
  ctx.globalAlpha = pale
  if (turn && count > STAY && time >= stop) {
    ctx.fillStyle = color('on-board')
    fitText(ctx, `Qua vạch rồi: ${count - STAY} em`, (sign.left + sign.right) / 2, caption.y, caption.size, sign.right - sign.left)
  }
  ctx.globalAlpha = 1
  drawSignal(view, sign, time <= 0 || time < go ? 'ready' : time < wait || (time >= again && time < stop) ? 'go' : time < red ? 'wait' : 'stop')
  if (turn && time >= stop) turn.four.forEach(drawName)
  if (butterfly) drawButterfly(view, butterfly.x, butterfly.y, big * 0.55, butterfly.flap)
  ctx.restore()

  /** Where everybody is. */
  function placesNow() {
    if (!turn) return start.map((place) => ({ ...place, size, moves: false }))
    const { plan, four } = turn
    const { cols } = crowd
    // In each row those in front walk farthest, so nobody walks into somebody else.
    const walks = plan.students.map((_, i) => {
      const row = Math.floor(i / start.cols)
      return plan.students.slice(row * start.cols, (row + 1) * start.cols).map(({ walk }) => walk).sort((a, b) => a - b)[i % start.cols]!
    })
    const done = 0.65 * share(go, wait) + 0.35 * share(wait, red)
    const halfway = start.map(({ x, y }, i) => ({ x: x + way * walks[i]! * done, y }))
    if (time < again) return halfway.map((place) => ({ ...place, size, moves: time > go && time < red }))
    // Who is in front goes to the back of the crowd, and who is above goes above, so that ways hardly cross.
    const seats: number[] = []
    const gone = players.map((_, i) => i).filter((i) => !four.includes(players[i]!)).sort((a, b) => halfway[b]!.x - halfway[a]!.x)
    for (let i = 0; i < gone.length; i += crowd.rows) {
      gone.slice(i, i + crowd.rows).sort((a, b) => halfway[a]!.y - halfway[b]!.y || a - b).forEach((one, j) => (seats[one] = (cols - 1 - i / crowd.rows) * crowd.rows + j))
    }
    return halfway.map(({ x, y }, i) => {
      const part = (time - again) / ((stop - again) * plan.students[i]!.pace)
      const row = four.indexOf(players[i]!)
      const to = row < 0 ? { ...crowd.places[seats[i]!]!, size } : { x: statueX, y: rowY(row), size: big }
      // First to the right height, so that nobody passes under the sign.
      return { x: mix(x, to.x, smooth(part)), y: mix(y, to.y, smooth(2.5 * part)), size: mix(size, to.size, smooth(part)), moves: part < 1 }
    })
  }

  function share(from: number, to: number) {
    return Math.min(Math.max((time - from) / (to - from), 0), 1)
  }

  function drawOne(player: Player, i: number) {
    const { x, y, size, moves } = places[i]!
    const rank = turn?.winners.indexOf(player) ?? -1
    const landed = rank < 0 ? Infinity : landings[rank]!
    const stays = time >= again && turn!.four.includes(player)
    ctx.globalAlpha = rank < 0 ? pale : 1
    const age = time - landed
    drawStudent(view, player, x, y, size, {
      // Each step is as long as the student is wide.
      step: moves ? Math.sin(((x - start[i]!.x) / size) * 1.6) : 0,
      arms: turn && time >= red && (time < again || (stays && time >= stop)) ? turn.plan.students[i]!.arms : null,
      called: age >= 0,
      strength: strength.number,
      lean: age >= 0 && age < WOBBLE ? Math.sin(age * 22) * 0.16 * (1 - age / WOBBLE) : 0,
    })
    // The four grow, so there is no room below them later on the way. Their names fade out until its middle.
    if (!named || (stays && time >= (again + stop) / 2)) return
    ctx.globalAlpha *= strength.name * (stays ? 1 - smooth((2 * (time - again)) / (stop - again)) : 1)
    ctx.fillStyle = color('on-board')
    fitText(ctx, player.shortName, x, y + size * 2.15, size * 0.75 * label, start.room)
  }

  /** The name of one of the four stands where the sign will be, so nothing moves or grows when it comes. */
  function drawName(player: Player, row: number) {
    const rank = turn!.winners.indexOf(player)
    const called = rank >= 0 && time >= landings[rank]!
    const y = rowY(row)
    const inset = high * (picks > 1 ? 0.75 : 0.25)
    const right = statueX - big * 1.6
    ctx.font = font(100)
    const words = Math.min((ctx.measureText(player.shortName).width / 100) * high * 0.55, right - pad - inset - high * 0.2)
    const wide = inset + words + high * 0.2
    if (!called) {
      ctx.globalAlpha = pale
      ctx.textAlign = 'left'
      ctx.fillStyle = color('on-board')
      fitText(ctx, player.shortName, right - wide + inset, y, high * 0.55, words)
      ctx.textAlign = 'center'
      ctx.globalAlpha = 1
      return
    }
    drawSign(view, player.shortName, right - wide, y, wide, high, inset)
    if (picks > 1) {
      ctx.font = font(high * 0.4)
      ctx.fillText(`${rank + 1}.`, right - wide + inset * 0.55, y)
    }
    // What the statue says, until the butterfly leaves.
    if (time >= (landings[rank + 1] ?? Infinity) - FLY) return
    const [x, below] = [statueX + big * 2, y + big * 0.75]
    ctx.fillStyle = color('on-board')
    ctx.beginPath()
    ctx.roundRect(x - big * 0.85, below - big * 0.36, big * 1.7, big * 0.72, big * 0.3)
    ctx.fill()
    ctx.fillStyle = color('ink')
    fitText(ctx, 'Hì hì!', x, below, big * 0.52, big * 1.5)
  }

  /** The butterfly flies on the side of the line, at a distance from everybody, until it sits down. */
  function butterflyAt() {
    if (!turn) return null
    const { stops, hop } = turn.plan
    // Only here the result comes in.
    const flights = [
      ...stops.map(({ at, row }) => ({ at, row, takes: hop, sits: false })),
      ...landings.map((at, i) => ({ at, row: turn.four.indexOf(turn.winners[i]!), takes: FLY, sits: true })),
    ]
    if (time < stops[0]!.at - hop) return null
    // The next one begins before the time at which it arrives.
    const now = flights.filter(({ at, takes }) => time >= at - takes).length - 1
    const { at, row, takes, sits } = flights[now]!
    const place = ({ row, sits }: { row: number; sits: boolean }) =>
      sits ? { x: statueX + big * 1.1, y: rowY(row) - big * 1.12 } : { x: statueX + big * 1.95, y: rowY(row) - big * 0.3 }
    const to = place({ row, sits })
    const above = row === 0 && now === 0 ? -big : height + big
    const before = now > 0 ? flights[now - 1]! : null
    const from = before ? place(before) : { x: to.x, y: above }
    // Landed is landed, also when the sum of two times is not exact. Story texts come at this moment.
    const part = time > at - 1e-9 ? 1 : smooth((time - at + takes) / takes)
    const out = Math.sin(Math.PI * part) * big * 0.4
    return {
      x: mix(from.x, to.x, part) + out,
      y: mix(from.y, to.y, part) + (sits && part === 1 ? 0 : Math.sin((time - at) * 6) * big * 0.08),
      flap: sits && part === 1 ? Math.cos((time - at) * 3) : Math.cos(time * 8),
      lightY: mix(before ? rowY(before.row) : rowY(row), rowY(row), part),
    }
  }

  /** From the sign to one of the four and the butterfly: a weak ray, which also passes others, and a brighter spot. */
  function drawLight(y: number) {
    const [x, wide, high] = [statueX + big * 0.8, big * 2.05, big * 1.55]
    const [fromX, fromY] = [sign.left, sign.top + sign.high / 2]
    const across = Math.atan2(y - fromY, x - fromX) + Math.PI / 2
    const on = smooth((time - stop) / 0.2)
    ctx.fillStyle = color('beak')
    ctx.globalAlpha = 0.12 * on
    ctx.beginPath()
    ctx.moveTo(fromX, fromY)
    for (const way of [-1, 1]) ctx.lineTo(x + Math.cos(across) * wide * 0.9 * way, y + Math.sin(across) * high * 0.9 * way)
    ctx.fill()
    ctx.globalAlpha = 0.35 * on
    ctx.beginPath()
    ctx.ellipse(x, y, wide, high, 0, 0, 2 * Math.PI)
    ctx.fill()
    ctx.globalAlpha = 1
  }
}

/** The largest size at which `count` cells fit, in units of the size, and how many are in a row. */
function fit(count: number, wide: number, high: number, cellWide: number, cellHigh: number) {
  let best = { cols: 1, rows: 1, size: 0 }
  for (let cols = 1; cols <= Math.max(count, 1); cols++) {
    const rows = Math.max(Math.ceil(count / cols), 1)
    const size = Math.min(wide / cols / cellWide, high / rows / cellHigh)
    if (size > best.size) best = { cols, rows, size }
  }
  return best
}

/** Where everything is. `size` and `big` are the radius of a student on the way and of one of the four. */
function placesFor(count: number, width: number, height: number, label: number) {
  const side = Math.min(width, height)
  const pad = side * 0.02
  const named = count <= MAX_NAMES
  const line = width * 0.58
  const row = Math.min(height / Math.min(count, STAY), height * 0.33)
  const big = Math.min(row * 0.29, width * 0.06)
  const statueX = line - big * 1.3
  const sign = { left: line + big * 1.65, right: width - pad, top: pad, high: Math.min(height * 0.17, width * 0.12) }
  const caption = { size: side * 0.06 * label, y: 0 }
  caption.y = sign.top + sign.high + caption.size * 0.8

  // Two arms, two feet, and the plinth or the name below. Those beyond the line have no plinth.
  const [wide, high] = named ? [5, 4.1] : [2.4, 2.9]
  const top = caption.y + caption.size * 0.7
  const [startWide, crowdWide, crowdHigh] = [width * 0.3, sign.right - sign.left, height - pad - top]
  const starts = fit(count, startWide, height - 2 * pad, wide, high)
  const [seatWide, seatHigh] = named ? [wide, 3.9] : [2.3, 2.5]
  const seats = fit(count - STAY, crowdWide, crowdHigh, seatWide, seatHigh)
  const size = Math.min(starts.size, count > STAY ? seats.size : Infinity, side * 0.07, big)

  const pitch = named ? startWide / starts.cols : size * wide
  const room = Math.min(pitch, size * 5, crowdWide / seats.cols) * 0.94
  const start = Array.from({ length: count }, (_, i) => ({
    x: pad + pitch * ((i % starts.cols) + 0.5),
    y: pad + ((height - 2 * pad) / starts.rows) * (Math.floor(i / starts.cols) + 0.5) + size * (1.3 - high / 2),
  }))
  const places = Array.from({ length: seats.cols * seats.rows }, (_, i) => ({
    x: sign.left + (crowdWide / seats.cols) * (Math.floor(i / seats.rows) + 0.5),
    y: top + (crowdHigh / seats.rows) * ((i % seats.rows) + 0.5) + size * (1.1 - seatHigh / 2),
  }))
  return {
    pad, line, size, big, statueX, sign, caption,
    /** The places at the start, how many are in a row, and the room for a name. */
    start: Object.assign(start, { cols: starts.cols, room }),
    pitch,
    /** The farthest way until the first stop. It ends behind the place of the four, so that nobody has to go back, and no name is on the line. */
    limit: Math.min(statueX - big * 0.2, line - big * 0.2 - (named ? room / 2 : 0)) - (pad + pitch * (starts.cols - 0.5)),
    /** The places beyond the line, column by column. */
    crowd: { ...seats, places },
    /** The rows of the four, and the height of their signs. */
    rowY: (i: number) => height / 2 + row * (i - (Math.min(count, STAY) - 1) / 2),
    high: Math.min(row * 0.8, statueX * 0.35),
  }
}

/** A disc with the number of a student, two arms and two feet. With `arms` it is a statue on a plinth. */
function drawStudent({ ctx, color, fillText }: View, player: Player, x: number, y: number, size: number, { step, arms, called, lean, strength }: {
  /** From -1 to 1, 0 for both feet on the ground. */
  step: number
  arms: [number, number] | null
  called: boolean
  lean: number
  /** Of the number, from 0 to 1. */
  strength: number
}) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 20, size / 20)
  if (arms) {
    ctx.fillStyle = color('rock')
    ctx.beginPath()
    ctx.roundRect(-18, 25, 36, 5, 2)
    ctx.fill()
  }
  ctx.rotate(lean)
  ctx.strokeStyle = color(player.color)
  ctx.lineWidth = 4.5
  ctx.beginPath()
  for (const way of [-1, 1]) {
    const angle = arms ? arms[way < 0 ? 0 : 1]! : -0.4 + 0.3 * step * way
    const [dx, dy, reach] = [Math.cos(angle) * way, -Math.sin(angle), arms ? 24.5 : 22]
    ctx.moveTo(dx * 18, dy * 18)
    ctx.lineTo(dx * reach, dy * reach)
    // The foot points to the line.
    ctx.moveTo(way * 7, 18)
    ctx.lineTo(way * 7, 23.5 - 4 * Math.max(step * way, 0))
    ctx.lineTo(way * 7 + 3.5, 23.5 - 4 * Math.max(step * way, 0))
  }
  ctx.stroke()
  ctx.fillStyle = color(player.color)
  ctx.beginPath()
  ctx.arc(0, 0, 20, 0, 2 * Math.PI)
  ctx.fill()
  if (called) {
    ctx.strokeStyle = color('beak')
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(0, 0, 21, 0, 2 * Math.PI)
    ctx.stroke()
  }
  ctx.fillStyle = color('on-student')
  ctx.font = font(23, 800)
  ctx.globalAlpha *= strength
  fillText(String(player.number), 0, 1)
  ctx.restore()
}

/** A road sign. Each signal has its own word and its own shape, so that nobody has to tell colors apart. Before the first one there is only a word. */
function drawSignal({ ctx, color }: View, { left, right, top, high }: { left: number; right: number; top: number; high: number }, signal: keyof typeof SIGNALS) {
  const middle = top + high / 2
  ctx.fillStyle = color('on-board')
  ctx.strokeStyle = color('board-frame')
  ctx.lineWidth = Math.max(high * 0.05, 1.5)
  ctx.beginPath()
  ctx.roundRect(left, top, right - left, high, high * 0.15)
  ctx.fill()
  ctx.stroke()

  let from = left
  if (signal !== 'ready') {
    const shape = Math.min(high * 0.36, (right - left) * 0.16)
    const x = left + shape * 1.4
    const points = {
      go: [[-1, -0.4], [0.05, -0.4], [0.05, -1], [1.05, 0], [0.05, 1], [0.05, 0.4], [-1, 0.4]],
      wait: [[0, -1], [1.1, 0.9], [-1.1, 0.9]],
      stop: Array.from({ length: 8 }, (_, i) => [Math.cos((i + 0.5) * (Math.PI / 4)), Math.sin((i + 0.5) * (Math.PI / 4))]),
    }[signal] as [number, number][]
    ctx.fillStyle = color(SIGNALS[signal].tint)
    ctx.beginPath()
    for (const [dx, dy] of points) ctx.lineTo(x + dx * shape, middle + dy * shape)
    ctx.fill()
    from = x + shape * 1.3
  }

  ctx.fillStyle = color('ink')
  fitText(ctx, SIGNALS[signal].word, (from + right) / 2, middle, high * 0.6, (right - from) * 0.92)
}

/** `size` is half of its width; `flap` from -1 to 1 opens and closes the wings. */
function drawButterfly({ ctx, color }: View, x: number, y: number, size: number, flap: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 20, size / 20)
  ctx.fillStyle = color('boost')
  const open = 0.45 + 0.55 * Math.abs(flap)
  for (const way of [-1, 1]) {
    ctx.beginPath()
    ctx.ellipse(way * 10 * open, -6, 10 * open, 11, 0, 0, 2 * Math.PI)
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(way * 8 * open, 9, 7 * open, 8, 0, 0, 2 * Math.PI)
    ctx.fill()
  }
  ctx.strokeStyle = color('ink')
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(0, -10)
  ctx.lineTo(0, 13)
  ctx.stroke()
  ctx.restore()
}
