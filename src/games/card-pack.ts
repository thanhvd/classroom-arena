import type { Beat, Cue, Game, Player, View } from '../games'
import { CardsIcon } from '../icons'
import { drawStar, fit, fitText, font, smooth } from './tools'

// Times are in seconds of the turn.

/** Seconds from the last name to the end of the turn. */
const REST = 1.4
/** Seconds in which a clue or a name turns over. What is on it can be seen from the middle on. */
export const TURN = 0.3
/** Seconds in which the pack makes room for the cards, and the clues for the names. */
const CHANGE = 0.25
/** Seconds in which a number becomes paler. */
const FADE = 0.15
/** Up to this many students there is room for names. */
const MAX_NAMES = 12
/** In a smaller class the half of the list would leave one student after the first clue. */
const MAX_WHOLE = 8

/** Of the pack only. They are the same in every turn. */
const LEVELS = [
  { word: 'LẤP LÁNH', tint: 'student-6' },
  { word: 'RỰC RỠ', tint: 'student-3' },
  { word: 'CHÓI LỌI', tint: 'beak' },
]

export const cardPack: Game = {
  id: 'card-pack',
  title: 'Gói thẻ ba manh mối',
  tag: 'Đoán dần ra tên',
  description:
    'Gói thẻ mở ra, lần lượt lật ba manh mối: số thứ tự, họ, rồi chữ cái đầu của tên. Cả lớp cùng đoán, thẻ ghi tên ai thì mời em đó.',
  Icon: CardsIcon,

  prepare(players, winners, seconds) {
    if (winners.length === 0) {
      return {
        seconds,
        beats: [{ at: 0, text: 'Gói thẻ còn dán kín. Thẻ ghi tên ai đây?' }],
        draw: (view) => drawTable(view, players, null, 0),
      }
    }
    const picks = winners.length
    const times = planTimes(picks, seconds)
    const clues = cluesFor(players)
    const cards = winners.map((student) => ({ student, clues: clues.map(({ read }) => read(student)), fitting: fittingFor(players, clues, student) }))

    const steps = clues.map((_, i): Beat => {
      const next = clues[i + 1] && `${spoken(clues[i + 1]!)}…`
      if (picks > 1 && cards.every(({ fitting }) => fitting[i]!.length === 1)) {
        return { at: times.counts[i]!, text: `Mỗi thẻ chỉ còn một em khớp! ${next ? `Cùng xem thử ${next}` : 'Cả lớp biết là ai rồi!'}` }
      }
      if (picks > 1) return { at: times.counts[i]!, text: `Mỗi thẻ còn mấy em khớp? ${next ? `Tiếp theo là ${next}` : 'Cả lớp cùng đoán nào!'}` }
      const [left, before] = [cards[0]!.fitting[i]!.length, cards[0]!.fitting[i - 1]?.length ?? players.length]
      const same = left === before
      const text = left > 1
        ? `${same ? 'Vẫn còn' : 'Còn'} ${left} em khớp! ${next ? `Tiếp theo là ${next}` : 'Cả lớp đoán ai nào?'}`
        : `${same && i > 0 ? 'Vẫn chỉ' : 'Chỉ'} một em khớp! ${next ? `Cùng xem thử ${next}` : 'Cả lớp biết là ai rồi!'}`
      return { at: times.counts[i]!, text }
    })
    const known = cards.every(({ fitting }) => fitting.at(-1)!.length === 1)
    const names = winners.map(({ name, shortName }) => (picks === 1 ? name : shortName))
    const beats: Beat[] = [
      { at: 0, text: 'Gói thẻ một sao đây! Lên sao nào!' },
      { at: times.two, text: 'Gói thẻ lên hai sao rồi!' },
      { at: times.three, text: `Ba sao! Mở gói xem ${spoken(clues[0]!)} nào!`, urgent: true },
      ...steps,
      { at: times.guess, text: known ? 'Nào, cả lớp cùng gọi tên!' : picks > 1 ? 'Thẻ nào ghi tên ai? Sắp lật rồi…' : `Ai trong ${cards[0]!.fitting.at(-1)!.length} em đây? Sắp lật rồi…` },
      ...names.slice(0, -1).map((name, i) => ({ at: times.names[i]!, text: `Thẻ ${i + 1} ghi tên ${name}!` })),
      { at: times.names.at(-1)!, text: `Thẻ mời ${new Intl.ListFormat('vi').format(names)}!` },
    ]
    const cues: Cue[] = [
      { at: times.open, sound: 'bump', shake: 0.5, flash: 0.4 },
      ...times.clues.map((at): Cue => ({ at, sound: 'tick' })),
      { at: times.names.at(-1)!, flash: 0.4 },
    ]
    return { seconds, beats, cues, draw: (view, time) => drawTable(view, players, { times, labels: clues.map(({ label }) => label), cards }, time) }
  },
}

export interface Times {
  /** When the pack gets the second and the third star. */
  two: number
  three: number
  /** When it opens. */
  open: number
  /** When each clue begins to turn over. */
  clues: number[]
  /** When the last number that does not fit has become paler and the count is there. */
  counts: number[]
  /** When the cards show "???". */
  guess: number
  /** When each name has been turned over. */
  names: number[]
}

/** The same for every result. */
export function planTimes(picks: number, seconds: number): Times {
  const last = seconds - REST
  const names = Array.from({ length: picks }, (_, i) => last - (0.35 + 0.02 * seconds) * (picks - 1 - i))
  const first = names[0]!
  const counts = [0.345, 0.575, 0.805].map((share) => share * first)
  return {
    two: 0.065 * first, three: 0.13 * first, open: 0.195 * first,
    clues: counts.map((at) => at - 0.1 * first), counts, guess: 0.9 * first, names,
  }
}

interface Clue {
  label: string
  /** One or two lines. Students with equal lines fit the same clue. */
  read: (player: Player) => string[]
}

/** For the story texts. "Họ" alone also means "they". */
const spoken = ({ label }: Clue) => (label === 'Họ' ? 'phần họ' : label.toLowerCase())

/** The words of a name in one spelling, without what only tells equal names apart: "An 2", "An B". In "Nguyễn Văn A" the letter is the name. */
function wordsOf(name: string) {
  const words = name.normalize('NFC').toLocaleUpperCase('vi').split(/\s+/)
  if (/(^| )(VĂN|THỊ) [A-H]$/.test(words.join(' '))) return words
  return words.length > 1 && /^\P{L}*[A-H]?\P{L}*$/u.test(words.at(-1)!) ? words.slice(0, -1) : words
}

/** The first letter of the given name. Tones do not make another letter, but the marks of Ă, Â, Đ, Ê, Ô, Ơ and Ư do. */
function letterOf(name: string) {
  const given = wordsOf(name).at(-1)!.normalize('NFD').replace(/[\u0300\u0301\u0303\u0309\u0323]/g, '').normalize('NFC')
  return (given.match(/\p{L}/u) ?? [...given])[0]!
}

/** What the clues say depends only on the class. */
export function cluesFor(players: Player[]): Clue[] {
  const numbers = players.map(({ number }) => number).sort((a, b) => a - b)
  const half = Math.ceil(numbers.length / 2)
  const halves = [numbers.slice(0, half), numbers.slice(half)]
  const oneWord = players.every(({ name }) => wordsOf(name).length === 1)
  return [
    {
      label: 'Số thứ tự',
      read: ({ number }) => {
        const own = halves.find((one) => one.includes(number))!
        return [number % 2 ? 'Số lẻ' : 'Số chẵn', ...(numbers.length > MAX_WHOLE ? [`từ ${own[0]} đến ${own.at(-1)}`] : [])]
      },
    },
    oneWord
      ? { label: 'Độ dài của tên', read: ({ name }) => [`${wordsOf(name)[0]!.match(/\p{L}/gu)?.length ?? 0} chữ cái`] }
      : { label: 'Họ', read: ({ name }) => [wordsOf(name).length > 1 ? wordsOf(name)[0]! : 'Không ghi họ'] },
    { label: 'Chữ cái đầu của tên', read: ({ name }) => [letterOf(name)] },
  ]
}

/** For each clue the students who fit it and all clues before it. */
function fittingFor(players: Player[], clues: Clue[], student: Player) {
  let left = players
  return clues.map(({ read }) => (left = left.filter((one) => read(one).join() === read(student).join())))
}

interface Card {
  student: Player
  clues: string[][]
  fitting: Player[][]
}

interface Turn {
  times: Times
  labels: string[]
  cards: Card[]
}

interface Box {
  x: number
  y: number
  w: number
  h: number
}

/** How far something has turned over: its height, and whether one can see what is on it. */
function turned(time: number, start: number) {
  const share = Math.min(Math.max((time - start) / TURN, 0), 1)
  // Turned is turned, also when the difference of two times is not exact.
  return share > 0.999 ? { height: 1, open: true } : { height: Math.abs(Math.cos(Math.PI * share)), open: share >= 0.5 }
}

function drawTable(view: View, players: Player[], turn: Turn | null, time: number) {
  const { ctx, width, height, color, textScale } = view
  const label = Math.min(textScale, 1.25)
  const pad = Math.min(width, height) * 0.025
  const wide = width > height * 1.1
  const inside = { x: pad, y: pad, w: width - 2 * pad, h: height - 2 * pad }
  const classBox: Box = wide ? { ...inside, w: inside.w * 0.36 } : { ...inside, y: height * 0.62, h: height * 0.38 - pad }
  const cardBox: Box = wide ? { ...inside, x: width * 0.39, w: width * 0.61 - pad } : { ...inside, h: height * 0.6 - pad }

  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  // Beyond the edges, because the picture can shake.
  ctx.fillStyle = color('water')
  ctx.fillRect(-30, -30, width + 60, height + 60)
  drawClass(view, players, turn, time, classBox, label)
  const opened = turn ? smooth((time - turn.times.open) / CHANGE) : 0
  if (turn && opened > 0) {
    ctx.globalAlpha = opened
    const { cards } = turn
    const gap = pad * 0.8
    const h = (cardBox.h - gap * (cards.length - 1)) / cards.length
    cards.forEach((_, i) => drawCard(view, turn, i, time, { ...cardBox, y: cardBox.y + (h + gap) * i, h }, label, opened))
  }
  if (opened < 1) {
    ctx.globalAlpha = 1 - opened
    drawPack(view, turn, time, cardBox)
  }
  if (turn) drawBurst(view, time - turn.times.open, cardBox)
  ctx.restore()
}

/** The numbers of all students who can be called. Those who fit no card any more become paler, one after the other. */
function drawClass(view: View, players: Player[], turn: Turn | null, time: number, { x, y, w, h }: Box, label: number) {
  const { ctx, color } = view
  const line = Math.min(h * 0.09, w * 0.075) * label
  const named = players.length <= MAX_NAMES
  const [cellWide, cellHigh] = named ? [4.6, 3.7] : [2.4, 2.4]
  const { cols, rows, size: most } = fit(players.length, w, h - line * 1.2, cellWide, cellHigh)
  const size = Math.min(most, Math.min(w, h) * 0.12)
  const [cellW, cellH] = [w / cols, (h - line * 1.2) / rows]
  const ended = turn !== null && time >= turn.times.names.at(-1)!

  if (turn && !ended && time >= turn.times.clues[0]! + TURN) {
    ctx.fillStyle = color('on-board')
    fitText(ctx, turn.cards.length > 1 ? 'Ai còn sáng là khớp ít nhất một thẻ' : 'Ai còn sáng là còn khớp', x + w / 2, y + line / 2, line * 0.8, w)
  }
  const pale = paleness()
  players.forEach((player, i) => {
    const rank = turn?.cards.findIndex(({ student }) => student === player) ?? -1
    const called = rank >= 0 && time >= turn!.times.names[rank]!
    const midX = x + cellW * ((i % cols) + 0.5)
    const midY = y + line * 1.2 + cellH * (Math.floor(i / cols) + 0.5) - (named ? size * 0.55 : 0)
    ctx.globalAlpha = called ? 1 : ended ? 0.25 : 1 - 0.75 * pale[i]!
    drawNumber(view, player, midX, midY, size)
    if (called) {
      ctx.strokeStyle = color('beak')
      ctx.lineWidth = size * 0.16
      ctx.beginPath()
      ctx.arc(midX, midY, size * 1.08, 0, 2 * Math.PI)
      ctx.stroke()
    }
    if (!named) return
    ctx.fillStyle = color('on-board')
    fitText(ctx, player.shortName, midX, midY + size * 1.7, size * 0.72 * label, cellW * 0.94)
  })
  ctx.globalAlpha = 1

  /** For each student from 0 to 1. Everybody leaves once, after the clue that does not fit. */
  function paleness() {
    const all = players.map(() => 0)
    turn?.times.clues.forEach((start, clue) => {
      const fits = (one: Player, step: number) => step < 0 || turn.cards.some(({ fitting }) => fitting[step]!.includes(one))
      const leaving = players.flatMap((one, i) => (fits(one, clue - 1) && !fits(one, clue) ? i : []))
      const from = start + TURN
      const each = (turn.times.counts[clue]! - from - FADE) / Math.max(leaving.length - 1, 1)
      leaving.forEach((i, place) => (all[i] = time >= turn.times.counts[clue]! ? 1 : smooth((time - from - each * place) / FADE)))
    })
    return all
  }
}

function drawNumber({ ctx, color }: View, player: Player, x: number, y: number, size: number) {
  ctx.fillStyle = color(player.color)
  ctx.beginPath()
  ctx.arc(x, y, size, 0, 2 * Math.PI)
  ctx.fill()
  ctx.fillStyle = color('on-student')
  ctx.font = font(size * 1.15, 800)
  ctx.fillText(String(player.number), x, y + size * 0.05)
}

function drawPack(view: View, turn: Turn | null, time: number, { x, y, w, h }: Box) {
  const { ctx, color } = view
  const { two, three } = turn?.times ?? { two: Infinity, three: Infinity }
  const level = time >= three ? 2 : time >= two ? 1 : 0
  /** It jumps a little when it gets a star. */
  const age = (time - (level === 2 ? three : two)) / 0.3
  const jump = level > 0 && age < 1 ? Math.sin(Math.PI * age) : 0
  const high = Math.min(h * 0.86, w * 1.1)
  const [half, top, teeth] = [high * 0.36, high * 0.5, 9]

  ctx.save()
  ctx.translate(x + w / 2, y + h / 2)
  ctx.scale(1 + 0.05 * jump, 1 + 0.05 * jump)
  ctx.fillStyle = color(LEVELS[level]!.tint)
  ctx.beginPath()
  // Closed above and below with a zigzag, like a bag of sweets.
  for (const way of [-1, 1]) {
    for (let i = 0; i <= teeth * 2; i++) ctx.lineTo(way * half * (i / teeth - 1), way * (top - (i % 2 ? high * 0.03 : 0)))
  }
  ctx.fill()
  ctx.strokeStyle = color('on-board')
  ctx.lineWidth = high * 0.008
  ctx.beginPath()
  for (const way of [-1, 1]) {
    ctx.moveTo(-half, way * high * 0.42)
    ctx.lineTo(half, way * high * 0.42)
  }
  ctx.stroke()
  ctx.fillStyle = color('on-board')
  ctx.fillRect(-half, -high * 0.2, half * 2, high * 0.4)
  const { globalAlpha } = ctx
  LEVELS.forEach((_, i) => {
    ctx.globalAlpha = globalAlpha * (i <= level ? 1 : 0.2)
    drawStar(view, (i - 1) * half * 0.58, -high * 0.07, half * 0.25)
  })
  ctx.globalAlpha = globalAlpha
  ctx.fillStyle = color('ink')
  fitText(ctx, LEVELS[level]!.word, 0, high * 0.12, high * 0.09, half * 1.8)
  ctx.restore()
}

/** A ring of small stars, `age` seconds after the pack has opened. */
function drawBurst(view: View, age: number, { x, y, w, h }: Box) {
  const share = age / 0.4
  if (share <= 0 || share >= 1) return
  const reach = Math.min(w, h) * (0.15 + 0.3 * share)
  view.ctx.globalAlpha = 1 - share
  for (let i = 0; i < 14; i++) {
    const angle = (i * Math.PI) / 7
    drawStar(view, x + w / 2 + Math.cos(angle) * reach, y + h / 2 + Math.sin(angle) * reach, Math.min(w, h) * 0.03)
  }
  view.ctx.globalAlpha = 1
}

/** `alpha` is how far the card has appeared. */
function drawCard(view: View, { times, labels, cards }: Turn, rank: number, time: number, box: Box, label: number, alpha: number) {
  const { ctx, color } = view
  const { student, clues, fitting } = cards[rank]!
  const name = turned(time, times.names[rank]! - TURN)
  const { x, y, w, h } = box
  ctx.fillStyle = color('board')
  ctx.strokeStyle = color(name.open ? 'beak' : 'board-frame')
  ctx.lineWidth = Math.min(w, h) * 0.025
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, Math.min(w, h) * 0.06)
  ctx.fill()
  ctx.stroke()

  const gap = Math.min(w, h) * 0.05
  const place = cards.length > 1 ? Math.min(h * 0.32, w * 0.1) : 0
  if (place) {
    ctx.fillStyle = color('on-board')
    ctx.font = font(place)
    ctx.fillText(`${rank + 1}.`, x + gap + place * 0.45, y + h / 2)
  }
  const inner = { x: x + gap + place, y: y + gap, w: w - 2 * gap - place, h: h - 2 * gap }
  const part = (i: number, { x, y, w, h }: Box, beside: boolean): Box => {
    const [wide, high] = [(w - gap * 2) / 3, (h - gap * 2) / 3]
    return beside ? { x: x + (wide + gap) * i, y, w: wide, h } : { x, y: y + (high + gap) * i, w, h: high }
  }

  // First the clues have the whole card, then they make room for the name.
  const moved = (time - times.guess + CHANGE) / CHANGE
  if (moved < 0.5) {
    ctx.globalAlpha = alpha * Math.min(1 - 2 * moved, 1)
    clues.forEach((lines, i) => {
      const { height, open } = turned(time, times.clues[i]!)
      const count = time >= times.counts[i]! ? `${fitting[i]!.length} em khớp` : ''
      drawPanel(view, part(i, inner, inner.w > inner.h * 1.8), height, open, (panel) => drawClue(view, panel, labels[i]!, open ? lines : null, count, label))
    })
  } else {
    ctx.globalAlpha = Math.min(2 * moved - 1, 1)
    const below = inner.h * 0.24
    drawPanel(view, { ...inner, h: inner.h - below - gap }, name.height, name.open, (panel) => {
      if (name.open) drawName(view, panel, student)
      else fitText(ctx, '???', panel.x + panel.w / 2, panel.y + panel.h / 2, panel.h * 0.8, panel.w)
    })
    clues.forEach((lines, i) => {
      drawPanel(view, part(i, { ...inner, y: inner.y + inner.h - below, h: below }, true), 1, true, ({ x, y, w, h }) => {
        // Below each other where the field is high enough.
        const rows = w < h * 2.5 ? lines : [lines.join(', ')]
        drawLines(ctx, rows, x + w / 2, y + h / 2, h * (rows.length > 1 ? 0.36 : 0.62), w * 0.92)
      })
    })
  }
  ctx.globalAlpha = 1
}

/** A field that can turn over: dark while it is closed, light when it is open. */
function drawPanel({ ctx, color }: View, box: Box, height: number, open: boolean, content: (box: Box) => void) {
  const { x, y, w, h } = box
  ctx.save()
  ctx.translate(0, y + h / 2)
  ctx.scale(1, height)
  ctx.translate(0, -y - h / 2)
  ctx.fillStyle = color(open ? 'on-board' : 'student-8')
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, Math.min(w, h) * 0.08)
  ctx.fill()
  ctx.fillStyle = color(open ? 'ink' : 'on-student')
  content(box)
  ctx.restore()
}

/** Without lines the clue is still closed. */
function drawClue({ ctx }: View, { x, y, w, h }: Box, title: string, lines: string[] | null, count: string, label: number) {
  const flat = w > h * 2.4
  // Beside an open clue there is room for the count.
  const [midX, room] = flat && lines ? [x + w * 0.36, w * 0.66] : [x + w / 2, w * 0.92]
  fitText(ctx, title, midX, y + h * 0.13, Math.min(h * 0.16, w * 0.1) * label, room)
  if (!lines) {
    fitText(ctx, '?', midX, y + h * 0.6, h * 0.5, w)
    return
  }
  const size = lines.length > 1 ? (flat ? 0.3 : 0.23) : flat ? 0.5 : 0.38
  drawLines(ctx, lines, midX, y + h * (flat ? 0.6 : 0.5), h * size, room)
  if (flat) fitText(ctx, count, x + w * 0.85, y + h * 0.6, h * 0.3, w * 0.26)
  else fitText(ctx, count, midX, y + h * 0.85, Math.min(h * 0.18, w * 0.13) * label, room)
}

/** One or two lines around the height `y`. */
function drawLines(ctx: CanvasRenderingContext2D, lines: string[], x: number, y: number, size: number, room: number) {
  lines.forEach((line, i) => fitText(ctx, line, x, y + (i - (lines.length - 1) / 2) * size * 1.05, size, room))
}

/** Number and full name, the last two words largest. */
function drawName(view: View, { x, y, w, h }: Box, student: Player) {
  const { ctx, color } = view
  const size = Math.min(h * 0.36, w * 0.09)
  drawNumber(view, student, x + size * 1.35, y + h / 2, size)
  const words = student.name.split(' ')
  const [left, room] = [x + size * 2.7, w - size * 3]
  const midX = left + room / 2
  ctx.fillStyle = color('ink')
  if (words.length > 2) fitText(ctx, words.slice(0, -2).join(' '), midX, y + h * 0.2, h * 0.24, room)
  fitText(ctx, words.slice(-2).join(' '), midX, y + h * (words.length > 2 ? 0.64 : 0.5), h * 0.5, room)
}
