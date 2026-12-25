import { CHARACTERS } from '../../src/data/characters'
import type { ManualId } from '../../src/data/manuals'
import type { CharacterDef, NeigongId } from '../../src/data/types'
import type { VariantId } from '../../src/data/variants'
import { computeBuild, type OwnedSkill } from '../../src/rules/build'
import { spawnEnemy, type Enemy } from '../../src/sim/enemies'
import { createWorld, stepWorld, STEP, type SimEvent, type World } from '../../src/sim/world'
import { IDLE } from './setup'

export interface Loadout {
  character?: string
  skills?: [string, number?, VariantId?][]
  neigong?: NeigongId | null
  seed?: number
  manuals?: ManualId[]
  gear?: string[]
}

export function armedWorld({ character = 'lucTranNhac', skills = [], neigong, seed = 1, manuals, gear = [] }: Loadout = {}): World {
  const hero = CHARACTERS.find((candidate) => candidate.id === character) as CharacterDef
  const owned = skills.map(([skillId, level = 1, variant]) => ({ skillId, level: level as OwnedSkill['level'], variant }))
  const build = computeBuild(hero, 'chinhTong', owned, gear, {}, manuals)
  build.stats.crit = 0
  build.resonance = {}
  if (neigong !== undefined) build.neigong = neigong
  const world = createWorld({ character: hero, build, skills: owned, wave: 1, seed })
  world.spawnBudget = Number.NEGATIVE_INFINITY
  return world
}

export function dummy(world: World, dx: number, dy: number, hp = 1_000_000): Enemy {
  const enemy = spawnEnemy(world, 'thoPhi', world.hero.x + dx, world.hero.y + dy)!
  enemy.hp = hp
  enemy.maxHp = hp
  enemy.speed = 0
  enemy.element = 'kim'
  enemy.contactCooldown = Number.POSITIVE_INFINITY
  return enemy
}

export function surround(world: World, count = 30, hp?: number): Enemy[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2
    const distance = 40 + (index % 3) * 30
    return dummy(world, Math.cos(angle) * distance, Math.sin(angle) * distance, hp)
  })
}

export function damageDone(enemies: Enemy[]): number {
  return enemies.reduce((total, enemy) => total + enemy.maxHp - enemy.hp, 0)
}

export function record(world: World, seconds: number): SimEvent[] {
  const events: SimEvent[] = []
  for (let step = 0; step < Math.round(seconds / STEP); step++) {
    stepWorld(world, IDLE)
    events.push(...world.events)
  }
  return events
}
