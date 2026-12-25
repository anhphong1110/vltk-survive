import { VARIANT_TUNING, huntBolts, rainBolts, stackedScale, type VariantId } from '../../data/variants'
import { aimPoint } from '../aim'
import { newCast } from '../cast'
import { callSkyBolts } from '../echoes'
import { capTraps, placeField } from '../fields'
import type { World } from '../world'
import { TARGET_REACH, landStrikes, screenPoints, seenFrom } from './landing'
import { announce, reach, spreadCentres, type CastFn } from './shared'

const aimed = (world: World) => aimPoint(world, reach(world, TARGET_REACH))

const noPhu: CastFn = (world, owned, _def, level) => {
  const radius = level.radius * VARIANT_TUNING.noPhu.radiusScale
  const point = aimed(world)
  announce(world, owned, radius, [point])
  const cast = newCast()
  landStrikes(world, owned, [point], radius, cast, stackedScale(level.count))
  callSkyBolts(world, owned, point, cast)
  return true
}

const phongAn: CastFn = (world, owned, _def, level) => {
  const { radiusScale, duration } = VARIANT_TUNING.phongAn
  const radius = level.radius * radiusScale
  const point = aimed(world)
  announce(world, owned, radius, [point])
  const cast = newCast()
  landStrikes(world, owned, [point], radius, cast)
  callSkyBolts(world, owned, point, cast)
  placeField(world, { kind: 'seal', skill: owned, ...point, radius, remaining: duration })
  return true
}

const buaBay: CastFn = (world, owned, _def, level) => {
  const { radiusScale, duration } = VARIANT_TUNING.buaBay
  const radius = level.radius * radiusScale
  announce(world, owned, radius, [])
  const cast = { ...newCast(), struck: new Set<number>() }
  for (const point of spreadCentres([aimed(world)], level.count, level.radius)) {
    placeField(world, { kind: 'trap', skill: owned, ...point, radius, remaining: duration, cast })
  }
  capTraps(world)
  return true
}

const muaSet: CastFn = (world, owned, _def, level) => {
  const { view, points } = screenPoints(world, rainBolts(level.count))
  announce(world, owned, level.radius, points)
  landStrikes(world, owned, points, level.radius, newCast(view))
  return true
}

const truyKich: CastFn = (world, owned, _def, level) => {
  const prey = seenFrom(world).seen.sort((a, b) => b.hp - a.hp)
  if (prey.length === 0) return false
  const { boltsPerTarget, delay, stagger } = VARIANT_TUNING.truyKich
  announce(world, owned, level.radius, [])
  const bolts = Math.min(huntBolts(level.count), prey.length * boltsPerTarget)
  for (let bolt = 0; bolt < bolts; bolt++) {
    const { id, x, y } = prey[bolt % prey.length]
    const remaining = delay + bolt * stagger
    placeField(world, { kind: 'bolt', skill: owned, x, y, targetId: id, radius: level.radius, remaining })
  }
  return true
}

const loiTran: CastFn = (world, owned) => {
  const { seen } = seenFrom(world)
  if (seen.length === 0) return false
  const { radius, duration } = VARIANT_TUNING.loiTran
  const crowdAt = seen.map(({ x, y }) => world.grid.inCircle(x, y, radius).length)
  const { x, y } = seen[crowdAt.indexOf(Math.max(...crowdAt))]
  announce(world, owned, radius, [])
  placeField(world, { kind: 'storm', skill: owned, x, y, radius, remaining: duration })
  return true
}

export const STRIKE_VARIANTS: Partial<Record<VariantId, CastFn>> = { noPhu, phongAn, buaBay, muaSet, truyKich, loiTran }
