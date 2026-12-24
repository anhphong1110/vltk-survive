import { BOSSES } from '../../../src/sim/bosses'
import { damageEnemy } from '../../../src/sim/combat'
import type { Enemy } from '../../../src/sim/enemies'
import { STEP, stepWorld, type World } from '../../../src/sim/world'
import { IDLE, quietWorld } from '../setup'

export function arena(wave: number): World {
  const world = quietWorld(wave)
  world.build.stats.armor = 0
  world.build.neigong = null
  return world
}

export function immortal(wave: number): World {
  const world = arena(wave)
  world.hero.hp = world.hero.maxHp = Number.MAX_SAFE_INTEGER
  return world
}

export const bossesOf = (world: World) => world.enemies.filter((enemy) => enemy.kind in BOSSES)
export const bossOf = (world: World) => bossesOf(world)[0]
export const kill = (world: World, enemy: Enemy) => damageEnemy(world, enemy, enemy.hp, false)
export const lost = (world: World) => world.hero.maxHp - world.hero.hp

export function watch(world: World, seconds: number, observe: () => void): void {
  for (let step = 0; step < Math.round(seconds / STEP); step++) {
    stepWorld(world, IDLE)
    observe()
  }
}
