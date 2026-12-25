/** What more than one game uses. */

import type { View } from '../games'

export const PLACES = ['Về nhất', 'Về nhì', 'Về ba']

/** From 0 to 1 without a sudden start or end. */
export function smooth(share: number) {
  const x = Math.min(Math.max(share, 0), 1)
  return x * x * (3 - 2 * x)
}

export function shuffled<T>(items: T[]) {
  const list = [...items]
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[list[i], list[j]] = [list[j]!, list[i]!]
  }
  return list
}

export const font = (size: number, weight = 700) => `${weight} ${size}px system-ui, sans-serif`

/** Writes in the wanted size, or smaller if there is less room. */
export function fitText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, room: number) {
  ctx.font = font(100)
  ctx.font = font(Math.min(size, room / (ctx.measureText(text).width / 100)))
  ctx.fillText(text, x, y, room)
}

/** A wooden sign with a name, which begins `inset` after the left edge. It has room for a picture before the name. */
export function drawSign({ ctx, color }: View, name: string, left: number, midY: number, wide: number, high: number, inset: number) {
  ctx.fillStyle = color('board')
  ctx.strokeStyle = color('board-frame')
  ctx.lineWidth = Math.max(high * 0.04, 2)
  ctx.beginPath()
  ctx.roundRect(left, midY - high / 2, wide, high, high * 0.2)
  ctx.fill()
  ctx.stroke()
  ctx.textAlign = 'left'
  ctx.fillStyle = color('on-board')
  fitText(ctx, name, left + inset, midY, high * 0.55, wide - inset - high * 0.2)
  ctx.textAlign = 'center'
}

/** The largest size at which `count` cells fit, in units of the size, and how many are in a row. */
export function fit(count: number, wide: number, high: number, cellWide: number, cellHigh: number) {
  let best = { cols: 1, rows: 1, size: 0 }
  for (let cols = 1; cols <= Math.max(count, 1); cols++) {
    const rows = Math.max(Math.ceil(count / cols), 1)
    const size = Math.min(wide / cols / cellWide, high / rows / cellHigh)
    if (size > best.size) best = { cols, rows, size }
  }
  return best
}

/** A star with a word in it. `size` is its radius. */
export function drawStar({ ctx, color, fillText }: View, x: number, y: number, size: number, text = '') {
  ctx.fillStyle = color('beak')
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const [angle, far] = [(i * Math.PI) / 5 - Math.PI / 2, i % 2 ? size * 0.62 : size]
    ctx.lineTo(x + Math.cos(angle) * far, y + Math.sin(angle) * far)
  }
  ctx.fill()
  if (!text) return
  ctx.fillStyle = color('ink')
  ctx.font = font(size * 0.8, 800)
  fillText(text, x, y + size * 0.06)
}
