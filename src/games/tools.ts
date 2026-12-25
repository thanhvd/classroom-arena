/** What more than one game uses. */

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
