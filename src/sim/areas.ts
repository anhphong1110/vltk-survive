import type { OwnedSkill } from '../rules/build'
import { circlesTouch, countdown, type Point } from './arena'
import { damageHero, strikeEnemy } from './combat'
import { releaseWhere } from './pool'
import type { World } from './world'

export interface Area extends Point {
  owner: 'hero' | 'enemy'
  radius: number
  damage: number
  skill: OwnedSkill | null
  remaining: number
  interval: number
  untilHit: number
}

export type AreaSpec = Omit<Area, 'skill' | 'untilHit'> & Partial<Pick<Area, 'skill'>>

export function spawnArea(world: World, spec: AreaSpec): Area {
  const area = world.pools.areas.take({ skill: null, ...spec, untilHit: 0 })
  world.areas.push(area)
  return area
}

export function stepAreas(world: World): void {
  for (const area of world.areas) {
    if (area.untilHit === 0) {
      hit(world, area)
      area.untilHit = area.interval
    }
    area.untilHit = countdown(area.untilHit)
    area.remaining = countdown(area.remaining)
  }
  releaseWhere(world.areas, world.pools.areas, (area) => area.remaining === 0)
}

function hit(world: World, area: Area): void {
  if (area.owner === 'enemy') {
    if (circlesTouch(area, world.hero)) damageHero(world, area.damage, null)
    return
  }
  for (const enemy of world.grid.inCircle(area.x, area.y, area.radius)) strikeEnemy(world, enemy, area)
}
