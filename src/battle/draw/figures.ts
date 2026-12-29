import { paintHero } from '../../art/figures/hero.ts'
import type { PosedHero } from '../../art/figures/heroArt.ts'
import { MAX_ACTIVE_ENEMIES } from '../../contracts/constants.ts'
import { ENTITY_FLAGS, type WorldSnapshot } from '../../contracts/snapshot.ts'
import { DEPTH_SCALE } from '../../shell/groundProjection.ts'
import { HERO_RADIUS_SU } from '../../sim/systems/heroSystem.ts'
import type { BattleLayers, Painter } from '../layers.ts'
import type { ArtLoader } from '../phaser/artLoader.ts'
import { drawFoe } from './foes.ts'
import { paintFallingHero } from './heroFall.ts'
import { interpolate } from './interpolate.ts'

const HERO_SLOT = MAX_ACTIVE_ENEMIES
const SHADOW_COLOR = 0x000000
const SHADOW_ALPHA = 0.35
const HERO_RING = 0xf3e6c4
const ELITE_RING = 0xffd05b
const BOSS_RING = 0xff4d3d
const RING_ALPHA = 0.9

const stageX = new Float64Array(MAX_ACTIVE_ENEMIES + 1)
const stageY = new Float64Array(MAX_ACTIVE_ENEMIES + 1)
const order = new Uint8Array(MAX_ACTIVE_ENEMIES + 1)
const feet = { x: 0, y: 0 }

export function drawFigures(
  layers: BattleLayers,
  world: Readonly<WorldSnapshot>,
  hero: PosedHero,
  alpha: number,
  nowMs: number,
  art: Pick<ArtLoader, 'has'>,
  heroFall = 0,
): void {
  const figures = sortByDepth(world, alpha)
  for (let index = 0; index < figures; index++) {
    const slot = order[index]!
    feet.x = stageX[slot]!
    feet.y = stageY[slot]!
    if (slot === HERO_SLOT) {
      drawShadow(layers.shadows, HERO_RADIUS_SU, HERO_RING)
      if (heroFall > 0) paintFallingHero(layers.figures, hero, feet, heroFall, world.hero.facingRadians)
      else paintHero(layers.figures, hero.art, hero.pose, feet)
    } else {
      drawShadow(layers.shadows, world.enemies.radius[slot]!, ringOf(world.enemies.flags[slot]!))
      drawFoe(layers.figures, world, slot, feet, nowMs, art)
    }
  }
}

function sortByDepth({ enemies, hero }: Readonly<WorldSnapshot>, alpha: number): number {
  for (let slot = 0; slot < enemies.count; slot++) {
    stageX[slot] = interpolate(enemies.previousX[slot]!, enemies.x[slot]!, alpha)
    stageY[slot] = interpolate(enemies.previousZ[slot]!, enemies.z[slot]!, alpha) * DEPTH_SCALE
    insert(slot, slot)
  }
  stageX[HERO_SLOT] = interpolate(hero.previousX, hero.x, alpha)
  stageY[HERO_SLOT] = interpolate(hero.previousZ, hero.z, alpha) * DEPTH_SCALE
  insert(HERO_SLOT, enemies.count)
  return enemies.count + 1
}

function insert(slot: number, sorted: number): void {
  const depth = stageY[slot]!
  let index = sorted
  while (index > 0 && stageY[order[index - 1]!]! > depth) {
    order[index] = order[index - 1]!
    index--
  }
  order[index] = slot
}

function ringOf(flags: number): number | null {
  if (flags & ENTITY_FLAGS.boss) return BOSS_RING
  return flags & ENTITY_FLAGS.elite ? ELITE_RING : null
}

function drawShadow(painter: Painter, radius: number, ring: number | null): void {
  const width = radius * 2
  painter.draw('disc', feet.x, feet.y, width, width * DEPTH_SCALE, SHADOW_COLOR, SHADOW_ALPHA)
  if (ring !== null) painter.draw('ring', feet.x, feet.y, width, width * DEPTH_SCALE, ring, RING_ALPHA)
}
