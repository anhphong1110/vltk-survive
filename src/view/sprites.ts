import type { Scene } from 'phaser'
import { FOE_FIGURES, HERO_FIGURES } from '../art/figures'
import { bakeFigure } from '../art/figures/bake'
import { RUN_FRAMES } from '../art/figures/foes/humanoidFoe'
import { frameKey, MOTION_FRAMES, type Facing, type Figure, type FrameKey, type Look, type Motion } from '../art/figures/types'
import { ELEMENT_COLORS, SCARF_COLORS } from '../art/palette'
import { isBoss } from '../data/bosses'
import { gearById } from '../data/gear'
import { elementOfSect } from '../data/sects'
import { ELEMENTS, type CharacterDef, type CharacterId, type Element, type Rarity } from '../data/types'
import type { Worn } from '../rules/gear'
import type { Point } from '../sim/arena'
import type { ActorKind, Enemy } from '../sim/enemies'

export const ALLY_KEY = 'lauLa'
const ALLY_SCARF = '#f0cf78'
const ENEMY_FPS = 10
const RUN_FPS = 14
const FPS: Record<Motion, number> = { idle: 5, run: RUN_FPS, dash: 1, cast: 15, runCast: RUN_FPS }
export const CAST_SECONDS = MOTION_FRAMES.cast / FPS.cast
const TURN_MARGIN = 0.1
const TIERS: Record<Rarity, Look['tier']> = { thuong: 1, quy: 2, hiem: 3 }

export function heroFigure(id: CharacterId): Figure {
  const figure = HERO_FIGURES[id]
  if (!figure) throw new Error(`No figure for: ${id}`)
  return figure
}

export function heroLook({ sect }: CharacterDef, { weapon }: Worn = {}): Look {
  const accent = `#${ELEMENT_COLORS[elementOfSect(sect)].toString(16).padStart(6, '0')}`
  return { accent, tier: weapon ? TIERS[gearById(weapon).rarity] : 0 }
}

export function bakeHero(scene: Scene, character: CharacterDef, worn?: Worn): void {
  bakeFigure(scene, character.id, heroFigure(character.id), heroLook(character, worn))
}

export function foeFigure(kind: ActorKind): Figure {
  const figure = FOE_FIGURES[kind]
  if (!figure) throw new Error(`No figure for: ${kind}`)
  return figure
}

function bakeFoe(scene: Scene, kind: ActorKind, element: Element): void {
  bakeFigure(scene, `${kind}-${element}`, foeFigure(kind), { accent: SCARF_COLORS[element], tier: 0 })
}

export function bakeEnemies(scene: Scene): void {
  for (const kind of Object.keys(FOE_FIGURES) as ActorKind[]) {
    if (!isBoss(kind)) for (const element of ELEMENTS) bakeFoe(scene, kind, element)
  }
  bakeFigure(scene, ALLY_KEY, foeFigure('thoPhi'), { accent: ALLY_SCARF, tier: 0 })
}

export function bakeBosses(scene: Scene, enemies: readonly Enemy[]): void {
  for (const { kind, element } of enemies) {
    if (isBoss(kind)) bakeFoe(scene, kind, element)
  }
}

export interface Turn {
  facing: Facing
  flip: boolean
}

export const FRONT_TURN: Turn = { facing: 'front', flip: false }

export function heroTurn({ x, y }: Point, previous: Turn): Turn {
  const backMargin = previous.facing === 'back' ? -TURN_MARGIN : TURN_MARGIN
  const flipMargin = previous.flip ? -TURN_MARGIN : TURN_MARGIN
  return { facing: -y - Math.abs(x) > backMargin ? 'back' : 'front', flip: -x > flipMargin }
}

export function heroMotion({ dashing, moving, sinceCast }: { dashing: boolean; moving: boolean; sinceCast: number }): Motion {
  if (dashing) return 'dash'
  if (sinceCast < CAST_SECONDS) return moving ? 'runCast' : 'cast'
  return moving ? 'run' : 'idle'
}

export function heroFrame({ facing, flip }: Turn, motion: Motion, time: number): { frame: FrameKey; flip: boolean } {
  const elapsed = Math.floor(time * FPS[motion])
  const index = motion === 'cast' ? Math.min(elapsed, MOTION_FRAMES.cast - 1) : elapsed % MOTION_FRAMES[motion]
  return { frame: frameKey(motion, facing, index), flip }
}

export function enemyFrame({ id }: Pick<Enemy, 'id'>, time: number): FrameKey {
  return frameKey('run', 'front', Math.floor(time * ENEMY_FPS + id * 1.7) % RUN_FRAMES)
}
