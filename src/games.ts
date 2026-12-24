import type { ComponentType } from 'preact'
import { wheel } from './games/wheel'

/** A student as a game shows them. */
export interface Player {
  id: string
  /** Roll number, from 1. */
  number: number
  /** Full name. */
  name: string
  /** The last two words, or the full name when these are not unique in the class. */
  shortName: string
  /** For `View.color`; text on it takes the color `on-student`. */
  color: string
}

/** What the stage says from this moment on. */
export interface Beat {
  /** Seconds from the start of the turn. */
  at: number
  text: string
  urgent?: boolean
}

export interface View {
  /**
   * Cleared, without settings from the picture before, and measured in CSS pixels. Nothing covers
   * any part of it.
   */
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  /**
   * Draws like `ctx.fillText`, but many times faster for text that turns, grows or shrinks. A text
   * should have one size and color per picture. For text that stands still `ctx.fillText` is right.
   */
  fillText: (text: string, x: number, y: number, maxWidth?: number) => void
  /** A color of the active theme, by the name of its variable in styles.css without the dashes. */
  color: (name: string) => string
}

/**
 * One turn of a game, as a function of time. It holds no timer, listener or loop: the stage asks
 * for a picture whenever it needs one, at any size and in any order.
 */
export interface Scene {
  /** How long it really takes. */
  seconds: number
  /**
   * In order. The first is at 0; the last is when all winners can be seen, at least a second before
   * the end. With reduced motion these are the only pictures.
   */
  beats: Beat[]
  draw: (view: View, time: number) => void
  /** Text that changes all the time, such as a name; shown large above the picture. */
  label?: (time: number) => string
}

export interface Game {
  id: string
  title: string
  tag: string
  description: string
  Icon: ComponentType
  /** With this, a swipe across the picture also starts a turn, and this is its first text. */
  swipeText?: string
  /**
   * Prepares a turn that ends on exactly these winners, which are 1 to 3 of the players. Everything
   * random is decided here. Without winners it is the picture before the start, of which only time
   * 0 is drawn. The picture at time 0 depends only on the players, never on winners or chance, so
   * that nothing jumps when a turn starts. There is always at least one player.
   */
  prepare: (players: Player[], winners: Player[], seconds: number) => Scene
}

/** The games that are ready. The place in the list is the number on the card. */
export const GAMES: Game[] = [wheel]
