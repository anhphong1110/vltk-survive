import type { Scene } from 'phaser'
import { bakePixels, bakeSprite, frameName } from '../art/bake'
import { CHARACTER_ART } from '../art/characters'
import { shardKey } from '../art/effects/shatter'
import { ENEMY_ART } from '../art/enemies'
import { ELEMENT_EYES } from '../art/palette'
import type { AnimKey, Side } from '../art/pixels'
import { ELEMENTS } from '../data/types'
import type { Point } from '../sim/arena'
import type { Enemy, EnemyKind } from '../sim/enemies'

export const HERO_ORIGIN_Y = 0.7
export const ENEMY_ORIGIN_Y = 0.625

const ENEMY_FPS = 8
const RUN_FPS = 11
const IDLE_FPS = 2.5

export function bakeActors(scene: Scene, characterId: string): void {
  const character = CHARACTER_ART[characterId]
  if (character) bakeSprite(scene, characterId, character)
  for (const [kind, art] of Object.entries(ENEMY_ART)) {
    for (const element of ELEMENTS) {
      const { bright, dim } = ELEMENT_EYES[element]
      const palette = { ...art.sprite.palette, [art.eyes.bright]: bright, [art.eyes.dim]: dim }
      bakeSprite(scene, `${kind}-${element}`, { ...art.sprite, palette })
    }
    art.shards.forEach((shard, index) => bakePixels(scene, shardKey(kind, index), shard, art.sprite.palette))
  }
}

export function sideOf({ x, y }: Point): Side {
  if (Math.abs(x) >= Math.abs(y)) return x < 0 ? 'left' : 'right'
  return y < 0 ? 'up' : 'down'
}

export function heroFrame(facing: Point, dashing: boolean, moving: boolean, time: number): string {
  const side = sideOf(facing)
  if (dashing) return frameName(`dash-${side}`, 0)
  if (moving) return frameName(`run-${side}`, Math.floor(time * RUN_FPS) % 4)
  return frameName(`idle-${side}`, Math.floor(time * IDLE_FPS) % 2)
}

export function enemyFrame(enemy: Enemy, target: Point, time: number): string {
  const side: Side = enemy.x - target.x > 8 ? 'left' : target.x - enemy.x > 8 ? 'right' : 'down'
  const anim: AnimKey = `run-${side}`
  return frameName(anim, Math.floor(time * ENEMY_FPS + enemy.id * 1.7) % 4)
}

export const hasEnemyArt = (kind: EnemyKind) => kind in ENEMY_ART
export const hasCharacterArt = (id: string) => id in CHARACTER_ART
