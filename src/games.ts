import type { ComponentType } from 'preact'
import { cardPack } from './games/card-pack'
import { clawMachine } from './games/claw-machine'
import { crewVote } from './games/crew-vote'
import { duckRace } from './games/duck-race'
import { marbleRace } from './games/marble-race'
import { passTheClock } from './games/pass-the-clock'
import { satellite } from './games/satellite'
import { shrinkingZone } from './games/shrinking-zone'
import { statues } from './games/statues'
import { wheel } from './games/wheel'
import type { SoundName } from './sound'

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

/** What the stage says from this moment on. The stage also plays a sound for it. */
export interface Beat {
  /** Seconds from the start of the turn. */
  at: number
  text: string
  urgent?: boolean
}

/**
 * Something the class hears or feels at a moment. The stage does it, as far as the settings allow. A
 * shake or a flash less than a second after the one before is left out, so that nothing flashes too
 * often. A game must not blink or shake by itself.
 */
export interface Cue {
  /** Seconds from the start of the turn, after 0. */
  at: number
  /** Besides the sounds of the story texts and the result, which every game has. */
  sound?: SoundName
  /**
   * From 0 to 1. The picture then moves by up to 2.5% of its smaller side, 20 px at most, so a
   * background that fills it should reach that far beyond its edges.
   */
  shake?: number
  /** From 0 to 1. Lights up what the game has drawn. */
  flash?: number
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
  /** 1, 1.25 or 1.5: how much larger the teacher wants labels, where there is room. */
  textScale: number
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
  /** In order. Must not tell who has been drawn before the picture does. */
  cues?: Cue[]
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
export const GAMES: Game[] = [marbleRace, shrinkingZone, cardPack, statues, crewVote, satellite, passTheClock, clawMachine, wheel, duckRace]
