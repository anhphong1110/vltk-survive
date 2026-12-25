import type { OwnedSkill } from '../rules/build'
import { living, type Attacker } from './attacker'
import { STEP, circlesTouch, countdown, type Point } from './arena'
import { steerBoomerang } from './behaviors/boomerang'
import { shatter, steerHoming } from './behaviors/projectile'
import { queueBurst } from './blasts'
import type { Cast } from './cast'
import { damageHero, strikeEnemy } from './combat'
import { isDashing } from './hero'
import { releaseWhere } from './pool'
import type { World } from './world'

export interface Shot extends Point {
  owner: 'hero' | 'enemy'
  vx: number
  vy: number
  radius: number
  damage: number
  skill: OwnedSkill | null
  remaining: number
  pierce: number
  hitIds: number[]
  scale: number
  motion: 'straight' | 'homing' | 'boomerang'
  turnAt: number
  returning: boolean
  shards: number
  bursts: boolean
  raw: boolean
  cast: Cast | null
  attacker: Attacker | null
}

type ShotOption = 'attacker' | 'cast' | 'skill' | 'pierce' | 'scale' | 'motion' | 'turnAt' | 'shards' | 'bursts' | 'raw'

export type ShotSpec = Omit<Shot, ShotOption | 'hitIds' | 'returning'> & Partial<Pick<Shot, ShotOption>>

const DEFAULTS = {
  skill: null,
  cast: null,
  attacker: null,
  pierce: 0,
  scale: 1,
  motion: 'straight',
  turnAt: 0,
  shards: 0,
  bursts: false,
  raw: false,
} as const

export function spawnShot(world: World, spec: ShotSpec): Shot {
  const shot = world.pools.shots.take({ ...DEFAULTS, ...spec, returning: false, hitIds: [] })
  world.shots.push(shot)
  return shot
}

export function stepShots(world: World): void {
  const inFlight = world.shots.length
  for (let index = 0; index < inFlight; index++) {
    const shot = world.shots[index]
    if (shot.motion === 'homing') steerHoming(world, shot)
    else if (shot.motion === 'boomerang') steerBoomerang(world, shot)
    shot.x += shot.vx * STEP
    shot.y += shot.vy * STEP
    if (shot.owner === 'hero') hitEnemies(world, shot)
    else hitHero(world, shot)
    shot.remaining = countdown(shot.remaining)
    if (isSpent(shot)) finish(world, shot)
  }
  releaseWhere(world.shots, world.pools.shots, isSpent)
}

function isSpent(shot: Shot): boolean {
  return shot.remaining === 0 || (shot.pierce < 0 && shot.motion !== 'boomerang')
}

function finish(world: World, shot: Shot): void {
  if (shot.shards > 0) shatter(world, shot)
  if (shot.bursts && shot.skill) queueBurst(world, shot.skill, shot.cast, shot.x, shot.y)
}

function hitEnemies(world: World, shot: Shot): void {
  for (const enemy of world.grid.inCircle(shot.x, shot.y, shot.radius)) {
    if (shot.pierce < 0) return
    if (shot.hitIds.includes(enemy.id)) continue
    shot.hitIds.push(enemy.id)
    shot.pierce--
    strikeEnemy(world, enemy, shot)
  }
}

function hitHero(world: World, shot: Shot): void {
  if (isDashing(world.hero) || !circlesTouch(shot, world.hero)) return
  shot.pierce = -1
  damageHero(world, shot.damage, living(shot.attacker))
}
