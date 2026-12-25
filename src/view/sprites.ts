import type { Scene } from 'phaser'
import { BAKE_SCALE } from '../art/figures/bake'
import { CELL, FOE_FPS, foeCell, foeKey, RUN_FRAMES } from '../art/figures/foes'
import { FEET_BELOW_CENTER, HERO_SCALE, heroCell, layers, onCell, type Pose, type Tier } from '../art/figures/hero'
import { feetBelow, frameKey, type Figure } from '../art/figures/types'
import { BOSS_STATS, isBoss } from '../data/bosses'
import { ENEMIES } from '../data/enemies'
import { gearById } from '../data/gear'
import type { CharacterDef, CharacterId, Rarity } from '../data/types'
import type { Worn } from '../rules/gear'
import type { ActorKind, Enemy } from '../sim/enemies'

const TIERS: Record<Rarity, Tier> = { thuong: 1, quy: 2, hiem: 3 }
const HERO_FIGURES: Partial<Record<CharacterId, Figure>> = { truongCo: { feet: FEET_BELOW_CENTER, tall: 48 } }
const PORTRAIT = { width: 56, height: 64, hip: { x: 28, y: 34 } }
const PORTRAIT_POSE: Pose = { aim: 2, step: null, motion: 'idle', seconds: 0, tier: 0 }

export function heroFigure(id: CharacterId): Figure {
  const figure = HERO_FIGURES[id]
  if (!figure) throw new Error(`No figure for: ${id}`)
  return figure
}

export const heroTier = ({ weapon }: Worn = {}): Tier => (weapon ? TIERS[gearById(weapon).rarity] : 0)

export function bakeHero(scene: Scene, { id }: CharacterDef): void {
  heroFigure(id)
  if (scene.textures.exists(id)) return
  const width = PORTRAIT.width * BAKE_SCALE
  const height = PORTRAIT.height * BAKE_SCALE
  const texture = scene.textures.createCanvas(id, width, height)!
  const scale = HERO_SCALE * BAKE_SCALE
  for (const key of layers(PORTRAIT_POSE)) {
    const cell = heroCell(key)
    if (!cell) continue
    const source = scene.textures.get(cell.sheet).getSourceImage() as CanvasImageSource
    const at = onCell(cell, PORTRAIT.hip, { x: 0, y: 0 })
    texture.context.drawImage(
      source, cell.x, cell.y, cell.w, cell.h,
      at.x * BAKE_SCALE, at.y * BAKE_SCALE, cell.w * scale, cell.h * scale,
    )
  }
  texture.add(frameKey('idle', 'front', 0), 0, 0, 0, width, height)
  texture.refresh()
}

export function foeFigure(kind: ActorKind): Figure {
  const { size, artHeight } = foeCell(foeKey(kind, 0))
  const { radius } = isBoss(kind) ? BOSS_STATS[kind] : ENEMIES[kind]
  return { feet: feetBelow(radius), tall: Math.round((size * artHeight) / CELL) }
}

export function enemyColumn({ id }: Pick<Enemy, 'id'>, time: number): number {
  return Math.floor(time * FOE_FPS + id * 1.7) % RUN_FRAMES
}
