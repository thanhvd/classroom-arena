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
