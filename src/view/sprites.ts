import type { Scene } from 'phaser'
import { bakePixels, bakeSprite, frameName } from '../art/bake'
import { shardKey } from '../art/effects/shatter'
import { ENEMY_ART } from '../art/enemies'
import { HERO_FIGURES } from '../art/figures'
import { bakeFigure } from '../art/figures/bake'
import { frameKey, MOTION_FRAMES, type Facing, type Figure, type FrameKey, type Look, type Motion } from '../art/figures/types'
import { ELEMENT_COLORS, ELEMENT_EYES } from '../art/palette'
import type { AnimKey, Side } from '../art/pixels'
import { gearById } from '../data/gear'
import { elementOfSect } from '../data/sects'
import { ELEMENTS, type CharacterDef, type CharacterId, type Rarity } from '../data/types'
import type { Worn } from '../rules/gear'
import type { Point } from '../sim/arena'
import type { Enemy } from '../sim/enemies'

const ENEMY_FPS = 8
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

export function bakeEnemies(scene: Scene): void {
  for (const [kind, art] of Object.entries(ENEMY_ART)) {
    for (const element of ELEMENTS) {
      const { bright, dim } = ELEMENT_EYES[element]
      const palette = { ...art.sprite.palette, [art.eyes.bright]: bright, [art.eyes.dim]: dim }
      bakeSprite(scene, `${kind}-${element}`, { ...art.sprite, palette })
    }
    art.shards.forEach((shard, index) => bakePixels(scene, shardKey(kind, index), shard, art.sprite.palette))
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

export function enemyFrame(enemy: Enemy, target: Point, time: number): string {
  const side: Side = enemy.x - target.x > 8 ? 'left' : target.x - enemy.x > 8 ? 'right' : 'down'
  const anim: AnimKey = `run-${side}`
  return frameName(anim, Math.floor(time * ENEMY_FPS + enemy.id * 1.7) % 4)
}
