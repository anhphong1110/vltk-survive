import type { OwnedSkill } from '../rules/build'
import { MANUAL_TUNING } from '../data/manuals'
import { VARIANT_TUNING } from '../data/variants'
import { STEP, countdown } from './arena'
import { landStrikes } from './behaviors/landing'
import { announce, nearest } from './behaviors/shared'
import { queueBurst } from './blasts'
import { isRepeat, newCast, type Cast } from './cast'
import { strikeEnemy } from './combat'
import { callSkyBolts } from './echoes'
import { applyStatus } from './statuses'
import type { World } from './world'

export interface Field {
  kind: 'seal' | 'trap' | 'storm' | 'bolt' | 'spark'
  skill: OwnedSkill
  x: number
  y: number
  radius: number
  age: number
  remaining: number
  wait: number
  targetId: number
  cast: Cast
}

const RETARGET_REACH = 320

export function placeField(world: World, spec: Pick<Field, 'kind' | 'skill' | 'x' | 'y' | 'radius' | 'remaining'> & Partial<Field>): void {
  world.fields.push({ age: 0, wait: 0, targetId: 0, cast: newCast(), ...spec })
}

export function capTraps(world: World): void {
  const spent = new Set([...overflowTraps(world, false), ...overflowTraps(world, true)])
  world.fields = world.fields.filter((field) => !spent.has(field))
}

function overflowTraps(world: World, repeated: boolean): Field[] {
  const traps = world.fields.filter((field) => field.kind === 'trap' && isRepeat(field.skill) === repeated)
  return traps.slice(0, Math.max(0, traps.length - VARIANT_TUNING.buaBay.maxTraps))
}

export function stepFields(world: World): void {
  for (const field of world.fields) {
    field.age += STEP
    field.remaining = countdown(field.remaining)
    STEPPERS[field.kind](world, field)
  }
  world.fields = world.fields.filter((field) => field.remaining > 0)
}

const STEPPERS: Record<Field['kind'], (world: World, field: Field) => void> = {
  seal(world, { x, y, radius }) {
    for (const enemy of world.grid.inCircle(x, y, radius)) applyStatus(enemy, 'slow', VARIANT_TUNING.phongAn.slowPower)
  },
  trap(world, field) {
    const { x, y, radius, skill, cast, age } = field
    const { armTime, triggerRadius } = VARIANT_TUNING.buaBay
    if (age < armTime || world.grid.inCircle(x, y, triggerRadius).length === 0) return
    world.events.push({ type: 'explosion', x, y, radius, skillId: skill.skillId, level: skill.level, hostile: false })
    landStrikes(world, skill, [field], radius, cast)
    callSkyBolts(world, skill, field, cast)
    field.remaining = 0
  },
  storm(world, field) {
    field.wait = countdown(field.wait)
    if (field.wait > 0) return
    field.wait = VARIANT_TUNING.loiTran.interval
    const { skill, cast } = field
    const inside = world.grid.inCircle(field.x, field.y, field.radius)
    for (let bolt = 0; bolt < VARIANT_TUNING.loiTran.targets && inside.length > 0; bolt++) {
      const [enemy] = inside.splice(world.rng.int(inside.length), 1)
      const { x, y, kind } = enemy
      world.events.push({ type: 'skyBolt', x, y, kind })
      strikeEnemy(world, enemy, { skill, cast, damage: 0 })
      if (!cast.burst.has(enemy.id)) queueBurst(world, skill, cast, x, y)
    }
  },
  bolt(world, field) {
    const target =
      world.enemies.find((enemy) => enemy.id === field.targetId && !enemy.dead) ??
      nearest(world, field, RETARGET_REACH).find((enemy) => !enemy.dead)
    if (target) Object.assign(field, { targetId: target.id, x: target.x, y: target.y })
    if (field.remaining > 0) return
    const { skill, radius, cast, x, y } = field
    announce(world, skill, radius, [{ x, y, kind: target?.kind }])
    landStrikes(world, skill, [field], radius, cast)
  },
  spark(world, { x, y, radius, skill, cast }) {
    const { scale } = MANUAL_TUNING.phongLoiBo
    for (const enemy of world.grid.inCircle(x, y, radius)) {
      if (cast.burst.has(enemy.id)) continue
      cast.burst.add(enemy.id)
      strikeEnemy(world, enemy, { skill, cast, damage: 0, scale, secondary: true })
    }
  },
}
