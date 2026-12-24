import type { NeigongId } from '../data/types'
import { queueBlast } from './blasts'
import { damageEnemy } from './combat'
import type { Enemy } from './enemies'
import type { World } from './world'

export interface ShieldSpec {
  capacity: number
  regenPerSecond: number
  delay: number
}

export interface NeigongHooks {
  attackSpeedBonus?: (world: World) => number
  onHeroHurt?: (world: World, amount: number, source: Enemy | null) => void
  onEnemyDeath?: (world: World, enemy: Enemy) => void
  maxPoisonStacks?: number
  summonSpeed?: number
  leechMultiplier?: number
  extraBounces?: number
  shield?: ShieldSpec
}

const REFLECTED_SHARE = 0.3
const BURNING_BLAST_SHARE = 0.5
const BURNING_BLAST_RADIUS = 48

export const NEIGONG: Record<NeigongId, NeigongHooks> = {
  phanDon: {
    onHeroHurt(world, amount, source) {
      if (source) damageEnemy(world, source, amount * REFLECTED_SHARE, false)
    },
  },
  xaKich: {},
  docTichTu: { maxPoisonStacks: Number.POSITIVE_INFINITY },
  thuNhanh: { summonSpeed: 1.3 },
  hanKich: {},
  hutMauKep: { leechMultiplier: 2 },
  hoaBao: {
    onEnemyDeath(world, enemy) {
      if (enemy.burnTime === 0) return
      const damage = enemy.lastHit * BURNING_BLAST_SHARE
      queueBlast(world, { x: enemy.x, y: enemy.y, radius: BURNING_BLAST_RADIUS, damage })
    },
  },
  lieuMang: {
    attackSpeedBonus: ({ hero }) => 100 * (1 - hero.hp / hero.maxHp),
  },
  loiNay: { extraBounces: 3 },
  khienCat: { shield: { capacity: 0.2, regenPerSecond: 0.05, delay: 3 } },
}

const NONE: NeigongHooks = {}

export function neigongOf(world: World): NeigongHooks {
  return world.build.neigong ? NEIGONG[world.build.neigong] : NONE
}
