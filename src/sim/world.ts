import { isBoss } from '../data/bosses'
import type { BuffId } from '../data/buffs'
import { relicOf, type RelicDef } from '../data/relics'
import type { CharacterDef, Element, RelicId } from '../data/types'
import type { VariantId } from '../data/variants'
import { waveDef } from '../data/waves'
import { readySlot, type BuffLoadout, type BuffSlot } from '../rules/buffs'
import type { Build, OwnedSkill } from '../rules/build'
import type { SkillRank } from '../rules/form'
import { createRng, type Rng } from '../rules/rng'
import { stepAllies, type Ally } from './allies'
import { STEP, type Point } from './arena'
import { stepAreas, type Area } from './areas'
import { stepOrbits, type Orbit } from './behaviors/orbit'
import { stepSummons, type Summon } from './behaviors/summon'
import { stepBirths, type Birth } from './births'
import { stepBlasts, type Blast } from './blasts'
import { stepBuffs } from './buffs'
import { stepSkills } from './casting'
import { collectAllCoins, stepCoins, type Coin } from './coins'
import { stepEchoes, type Echo } from './echoes'
import { stepEnemies, type ActorKind, type Enemy } from './enemies'
import { stepFields, type Field } from './fields'
import { createGearState, stepGear, type GearState } from './gearEffects'
import { createGrid, type Grid } from './grid'
import { stepGuards, type Guard } from './guards'
import { createHero, stepHero, type Hero } from './hero'
import { createManualState, stepDashTrail, type ManualState } from './manuals'
import { createPool, releaseWhere, type Pool } from './pool'
import { separateEnemies } from './separation'
import { shieldCapacity, stepShield } from './shield'
import { stepShots, type Shot } from './shots'
import { OPENING_SPAWN_BUDGET, spawnBosses, spawnEnemies } from './spawner'
import { stepStatuses } from './statuses'
import { stepTelegraphs, type Telegraph } from './telegraphs'
import { stepTraining, trainingPosts, type TrainingPost } from './training'

export { ARENA, STEP, VIEW, viewRect } from './arena'
export { waveDef }
export type { Area, Coin, Enemy, Hero, Shot, Telegraph }

export interface Input {
  x: -1 | 0 | 1
  y: -1 | 0 | 1
  dash: boolean
  aim: Point | null
  buffs: readonly [boolean, boolean]
}

export interface Target extends Point {
  kind?: ActorKind
}

export type SimEvent =
  | { type: 'enemyHit'; x: number; y: number; amount: number; crit: boolean; kind: ActorKind }
  | { type: 'enemyDeath'; x: number; y: number; kind: ActorKind; element: Element }
  | { type: 'lineStrike'; x: number; y: number; angle: number; length: number }
  | { type: 'heroHit'; x: number; y: number; amount: number }
  | { type: 'warning'; x: number; y: number }
  | { type: 'pickup'; x: number; y: number; value: number }
  | { type: 'cast'; skillId: string; level: SkillRank; variant?: VariantId; x: number; y: number; radius: number; points: Target[] }
  | { type: 'attack'; skillId: string; level: SkillRank; x: number; y: number; radius: number; from: Point }
  | { type: 'explosion'; x: number; y: number; radius: number; skillId: string | null; level: SkillRank; hostile: boolean }
  | { type: 'block'; x: number; y: number; amount: number; skillId: string; level: SkillRank; radius: number }
  | { type: 'shieldHit'; x: number; y: number; amount: number }
  | { type: 'heal'; x: number; y: number; amount: number; skillId: string; level: SkillRank }
  | { type: 'birth'; x: number; y: number }
  | { type: 'buff'; x: number; y: number; id: BuffId }
  | ({ type: 'skyBolt' } & Target)
  | ({ type: 'arc'; points: Target[] } & Target)

export interface World {
  time: number
  wave: number
  hero: Hero
  enemies: Enemy[]
  shots: Shot[]
  areas: Area[]
  telegraphs: Telegraph[]
  births: Birth[]
  coins: Coin[]
  events: SimEvent[]
  status: 'fighting' | 'cleared' | 'dead'
  collected: number
  expGained: number
  kills: number
  clearedHpRatio: number
  rng: Rng
  skills: OwnedSkill[]
  cooldowns: number[]
  orbits: Orbit[]
  summons: Summon[]
  guards: Guard[]
  blasts: Blast[]
  echoes: Echo[]
  fields: Field[]
  allies: Ally[]
  relics: RelicId[]
  buffs: [BuffSlot | null, BuffSlot | null]
  build: Build
  pools: { enemies: Pool<Enemy>; shots: Pool<Shot>; areas: Pool<Area>; coins: Pool<Coin> }
  grid: Grid
  spawnBudget: number
  lastEnemyId: number
  training: TrainingPost[] | null
  manual: ManualState
  gear: GearState
}

export function createWorld(setup: {
  character: CharacterDef
  build: Build
  skills: OwnedSkill[]
  wave: number
  seed: number
  buffs?: BuffLoadout
  relics?: readonly RelicId[]
  training?: boolean
}): World {
  const { build, skills, wave, seed, buffs: [left, right] = [null, null], relics = [], training = false } = setup
  const world: World = {
    time: 0,
    wave,
    hero: createHero(build.stats.hp),
    enemies: [],
    shots: [],
    areas: [],
    telegraphs: [],
    births: [],
    coins: [],
    events: [],
    status: 'fighting',
    collected: 0,
    expGained: 0,
    kills: 0,
    clearedHpRatio: 0,
    rng: createRng(seed),
    skills: skills.map((skill) => ({ ...skill })),
    cooldowns: skills.map(() => 0),
    orbits: [],
    summons: [],
    guards: [],
    blasts: [],
    echoes: [],
    fields: [],
    allies: [],
    relics: [...relics],
    buffs: [left && readySlot(left), right && readySlot(right)],
    build,
    pools: { enemies: createPool(), shots: createPool(), areas: createPool(), coins: createPool() },
    grid: createGrid(),
    spawnBudget: OPENING_SPAWN_BUDGET,
    lastEnemyId: 0,
    training: training ? trainingPosts() : null,
    manual: createManualState(),
    gear: createGearState(),
  }
  world.hero.shield = shieldCapacity(world)
  const { boss } = waveDef(wave)
  if (boss) spawnBosses(world, boss)
  stepTraining(world)
  return world
}

export function stepWorld(world: World, input: Input): void {
  world.events.length = 0
  if (world.status !== 'fighting') return
  world.time += STEP
  stepHero(world, input)
  stepBuffs(world, input)
  stepShield(world)
  if (!world.training) spawnEnemies(world)
  stepStatuses(world)
  stepBirths(world)
  stepEnemies(world)
  world.grid.rebuild(world.enemies)
  separateEnemies(world)
  world.grid.rebuild(world.enemies)
  stepGear(world)
  stepEchoes(world)
  stepSkills(world)
  stepSummons(world)
  stepAllies(world)
  stepOrbits(world)
  stepGuards(world)
  stepShots(world)
  stepAreas(world)
  stepDashTrail(world)
  stepFields(world)
  stepBlasts(world)
  stepTelegraphs(world)
  stepCoins(world)
  releaseWhere(world.enemies, world.pools.enemies, (enemy) => enemy.dead)
  if (world.training) stepTraining(world)
  else if (isWaveOver(world)) clearWave(world)
}

function isWaveOver(world: World): boolean {
  const { duration } = waveDef(world.wave)
  if (duration === null) return !world.enemies.some((enemy) => isBoss(enemy.kind))
  return world.status === 'fighting' && world.time > duration - STEP / 2
}

function clearWave(world: World): void {
  world.status = 'cleared'
  world.clearedHpRatio = world.hero.hp / world.hero.maxHp
  world.hero.hp = world.hero.maxHp
  collectAllCoins(world)
  removeHazards(world)
}

export function bossRelic({ wave }: World): RelicDef | null {
  const { boss } = waveDef(wave)
  return boss ? relicOf(boss) : null
}

function removeHazards(world: World): void {
  world.telegraphs = []
  world.births = []
  world.echoes = []
  world.fields = []
  releaseWhere(world.shots, world.pools.shots, (shot) => shot.owner === 'enemy')
  releaseWhere(world.areas, world.pools.areas, (area) => area.owner === 'enemy')
}
