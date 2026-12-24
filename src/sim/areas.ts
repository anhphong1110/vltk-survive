import type { OwnedSkill } from '../rules/build'
import { circlesTouch, countdown, type Point } from './arena'
import { living, type Attacker } from './attacker'
import { dragInward } from './behaviors/pull'
import { queueBurst } from './blasts'
import type { Cast } from './cast'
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
  follow: boolean
  pull: boolean
  bursts: boolean
  cast: Cast | null
  attacker: Attacker | null
}

type AreaOption = 'attacker' | 'cast' | 'skill' | 'follow' | 'pull' | 'bursts'

export type AreaSpec = Omit<Area, AreaOption | 'untilHit'> & Partial<Pick<Area, AreaOption>>

export function spawnArea(world: World, spec: AreaSpec): Area {
  const defaults = { skill: null, cast: null, attacker: null, follow: false, pull: false, bursts: false }
  const area = world.pools.areas.take({ ...defaults, ...spec, untilHit: 0 })
  world.areas.push(area)
  return area
}

export function stepAreas(world: World): void {
  for (const area of world.areas) {
    if (area.follow) {
      area.x = world.hero.x
      area.y = world.hero.y
    }
    if (area.pull) dragInward(world, area)
    if (area.untilHit === 0) {
      hit(world, area)
      area.untilHit = area.interval
    }
    area.untilHit = countdown(area.untilHit)
    area.remaining = countdown(area.remaining)
    if (area.remaining === 0 && area.bursts && area.skill) queueBurst(world, area.skill, area.cast, area.x, area.y)
  }
  releaseWhere(world.areas, world.pools.areas, (area) => area.remaining === 0)
}

function hit(world: World, area: Area): void {
  if (area.owner === 'enemy') {
    if (circlesTouch(area, world.hero)) damageHero(world, area.damage, living(area.attacker))
    return
  }
  for (const enemy of world.grid.inCircle(area.x, area.y, area.radius)) strikeEnemy(world, enemy, area)
}
