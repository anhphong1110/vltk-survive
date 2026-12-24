import { newCast } from '../cast'
import { hasEffect } from '../combat'
import { spawnShot, type Shot, type ShotSpec } from '../shots'
import type { World } from '../world'
import { announce, nearest, reach, type CastFn } from './shared'

const SPEED = 320
const REPEAT_SPREAD = 0.2
const HOMING_RADIUS = 160
const SHARD_COUNT = 3
const SHARD_SCALE = 0.4
const SHARD_RADIUS = 10
const SHARD_DURATION = 0.25

export const castProjectile: CastFn = (world, owned, def, level) => {
  const speed = reach(world, SPEED)
  const targets = nearest(world, world.hero, speed * level.duration)
  if (targets.length === 0) return false
  const { x, y } = world.hero
  announce(world, owned, speed * level.duration, targets.slice(0, level.count))
  const pierces = def.id === 'xuyenVan' || hasEffect(owned, 'pierce')
  const cast = newCast()
  for (let index = 0; index < level.count; index++) {
    const angle = def.id === 'vanDinh' ? (index / level.count) * Math.PI * 2 : aim(world, targets, index)
    spawnShot(world, {
      owner: 'hero',
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: level.radius,
      damage: 0,
      skill: owned,
      cast,
      remaining: level.duration,
      pierce: pierces ? Number.POSITIVE_INFINITY : 0,
      motion: def.id === 'phiDiep' ? 'homing' : 'straight',
      shards: def.id === 'nguyetNha' ? SHARD_COUNT : 0,
      bursts: true,
    })
  }
  return true
}

export function aim(world: World, targets: readonly { x: number; y: number }[], index: number): number {
  const target = targets[index % targets.length]
  const volley = Math.floor(index / targets.length)
  const side = volley % 2 === 0 ? -1 : 1
  const offset = Math.ceil(volley / 2) * side * REPEAT_SPREAD
  return Math.atan2(target.y - world.hero.y, target.x - world.hero.x) + offset
}

export function steerHoming(world: World, shot: Shot): void {
  const target = nearest(world, shot, HOMING_RADIUS).find((enemy) => !shot.hitIds.includes(enemy.id))
  if (!target) return
  const speed = Math.hypot(shot.vx, shot.vy)
  const distance = Math.hypot(target.x - shot.x, target.y - shot.y) || 1
  shot.vx = ((target.x - shot.x) / distance) * speed
  shot.vy = ((target.y - shot.y) / distance) * speed
}

export function shatter(world: World, shot: Shot): void {
  const heading = Math.atan2(shot.vy, shot.vx)
  const speed = Math.hypot(shot.vx, shot.vy)
  for (let index = 0; index < shot.shards; index++) {
    const angle = heading + (index / shot.shards) * Math.PI * 2
    const shard: ShotSpec = {
      owner: shot.owner,
      x: shot.x,
      y: shot.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: SHARD_RADIUS,
      damage: 0,
      skill: shot.skill,
      cast: shot.cast,
      scale: SHARD_SCALE,
      remaining: SHARD_DURATION,
    }
    spawnShot(world, shard).hitIds.push(...shot.hitIds)
  }
}
