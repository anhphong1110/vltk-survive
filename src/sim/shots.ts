import type { OwnedSkill } from '../rules/build'
import { STEP, circlesTouch, countdown, type Point } from './arena'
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
}

export type ShotSpec = Omit<Shot, 'skill' | 'pierce' | 'hitIds'> & Partial<Pick<Shot, 'skill' | 'pierce'>>

export function spawnShot(world: World, spec: ShotSpec): Shot {
  const shot = world.pools.shots.take({ skill: null, pierce: 0, ...spec, hitIds: [] })
  world.shots.push(shot)
  return shot
}

export function stepShots(world: World): void {
  for (const shot of world.shots) {
    shot.x += shot.vx * STEP
    shot.y += shot.vy * STEP
    if (shot.owner === 'hero') hitEnemies(world, shot)
    else hitHero(world, shot)
    shot.remaining = countdown(shot.remaining)
  }
  releaseWhere(world.shots, world.pools.shots, (shot) => shot.remaining === 0 || shot.pierce < 0)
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
  damageHero(world, shot.damage, null)
}
