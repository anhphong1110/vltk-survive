import type { CharacterDef, Element } from '../data/types'
import { waveDef } from '../data/waves'
import type { Build, OwnedSkill } from '../rules/build'
import { createRng, type Rng } from '../rules/rng'
import { STEP, countdown, type Point } from './arena'
import { stepAreas, type Area } from './areas'
import { stepOrbits, type Orbit } from './behaviors/orbit'
import { stepSummons, type Summon } from './behaviors/summon'
import { stepBlasts, type Blast } from './blasts'
import { stepSkills } from './casting'
import { collectAllCoins, stepCoins, type Coin } from './coins'
import { stepEnemies, type Enemy, type EnemyKind } from './enemies'
import { createGrid, type Grid } from './grid'
import { stepGuards, type Guard } from './guards'
import { createHero, stepHero, type Hero } from './hero'
import { createPool, releaseWhere, type Pool } from './pool'
import { separateEnemies } from './separation'
import { shieldCapacity, stepShield } from './shield'
import { stepShots, type Shot } from './shots'
import { OPENING_SPAWN_BUDGET, spawnEnemies } from './spawner'
import { stepStatuses } from './statuses'

type SkillRank = OwnedSkill['level']

export { ARENA, STEP, VIEW, viewRect } from './arena'
export { waveDef }
export type { Area, Coin, Enemy, Hero, Shot }

export interface Telegraph {
  shape: 'circle' | 'line'
  x: number
  y: number
  size: number
  angle: number
  remaining: number
  total: number
}

export interface Input {
  x: -1 | 0 | 1
  y: -1 | 0 | 1
  dash: boolean
}

export type SimEvent =
  | { type: 'enemyHit'; x: number; y: number; amount: number; crit: boolean }
  | { type: 'enemyDeath'; x: number; y: number; kind: EnemyKind; element: Element }
  | { type: 'heroHit'; x: number; y: number; amount: number }
  | { type: 'pickup'; x: number; y: number; value: number }
  | { type: 'cast'; skillId: string; level: SkillRank; x: number; y: number; radius: number; points: Point[] }
  | { type: 'attack'; skillId: string; level: SkillRank; x: number; y: number; radius: number; from: Point }
  | { type: 'explosion'; x: number; y: number; radius: number; skillId: string | null; level: SkillRank }
  | { type: 'block'; x: number; y: number; amount: number; skillId: string; level: SkillRank }
  | { type: 'shieldHit'; x: number; y: number; amount: number }
  | { type: 'heal'; x: number; y: number; amount: number; skillId: string; level: SkillRank }

export interface World {
  time: number
  wave: number
  hero: Hero
  enemies: Enemy[]
  shots: Shot[]
  areas: Area[]
  telegraphs: Telegraph[]
  coins: Coin[]
  events: SimEvent[]
  status: 'fighting' | 'cleared' | 'dead'
  collected: number
  rng: Rng
  skills: OwnedSkill[]
  cooldowns: number[]
  orbits: Orbit[]
  summons: Summon[]
  guards: Guard[]
  blasts: Blast[]
  build: Build
  pools: { enemies: Pool<Enemy>; shots: Pool<Shot>; areas: Pool<Area>; coins: Pool<Coin> }
  grid: Grid
  spawnBudget: number
  lastEnemyId: number
}

const BOSS_STAND_IN_DURATION = 60

export function createWorld(setup: {
  character: CharacterDef
  build: Build
  skills: OwnedSkill[]
  wave: number
  seed: number
}): World {
  const { build, skills, wave, seed } = setup
  const world: World = {
    time: 0,
    wave,
    hero: createHero(build.stats.hp),
    enemies: [],
    shots: [],
    areas: [],
    telegraphs: [],
    coins: [],
    events: [],
    status: 'fighting',
    collected: 0,
    rng: createRng(seed),
    skills: skills.map((skill) => ({ ...skill })),
    cooldowns: skills.map(() => 0),
    orbits: [],
    summons: [],
    guards: [],
    blasts: [],
    build,
    pools: { enemies: createPool(), shots: createPool(), areas: createPool(), coins: createPool() },
    grid: createGrid(),
    spawnBudget: OPENING_SPAWN_BUDGET,
    lastEnemyId: 0,
  }
  world.hero.shield = shieldCapacity(world)
  return world
}

export function stepWorld(world: World, input: Input): void {
  world.events.length = 0
  if (world.status !== 'fighting') return
  world.time += STEP
  stepHero(world, input)
  stepShield(world)
  spawnEnemies(world)
  stepStatuses(world)
  stepEnemies(world)
  world.grid.rebuild(world.enemies)
  separateEnemies(world)
  world.grid.rebuild(world.enemies)
  stepSkills(world)
  stepSummons(world)
  stepOrbits(world)
  stepGuards(world)
  stepShots(world)
  stepAreas(world)
  stepBlasts(world)
  stepTelegraphs(world)
  stepCoins(world)
  releaseWhere(world.enemies, world.pools.enemies, (enemy) => enemy.dead)
  if (isWaveOver(world)) clearWave(world)
}

function stepTelegraphs(world: World): void {
  for (const telegraph of world.telegraphs) telegraph.remaining = countdown(telegraph.remaining)
  world.telegraphs = world.telegraphs.filter((telegraph) => telegraph.remaining > 0)
}

function isWaveOver(world: World): boolean {
  const length = waveDef(world.wave).duration ?? BOSS_STAND_IN_DURATION
  return world.status === 'fighting' && world.time > length - STEP / 2
}

function clearWave(world: World): void {
  world.status = 'cleared'
  world.hero.hp = world.hero.maxHp
  collectAllCoins(world)
}
