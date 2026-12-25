import type { OwnedSkill } from '../../rules/build'
import { queueBurst } from '../blasts'
import { isRepeat, newCast, type Cast } from '../cast'
import { hasEffect, spendHealth, strikeEnemy } from '../combat'
import { queueEchoes } from '../echoes'
import { queueReverseWave, raiseWard } from '../manuals'
import { spawnShot } from '../shots'
import { radiusScaleOf, shapeWave } from '../variants'
import type { World } from '../world'
import { announce, nearest, reach, type CastFn } from './shared'

const BLOOD_PRICE = 0.05
const MAX_BURSTS = 8
const WAVE_SHOTS = 8
const WAVE_SPEED = 360
const WAVE_DURATION = 0.6

export const castNova: CastFn = (world, owned, def, level) => {
  const radius = reach(world, level.radius) * radiusScaleOf(owned)
  const targets = nearest(world, world.hero, radius)
  const costsBlood = def.id === 'nhienHuyet'
  if (costsBlood && targets.length === 0) return false
  announce(world, owned, radius, [world.hero])
  if (costsBlood && !isRepeat(owned)) spendHealth(world, BLOOD_PRICE)
  shapeWave(world, owned, targets, radius)
  raiseWard(world, owned, targets)
  const cast = newCast()
  const struck = targets.slice(0, MAX_BURSTS)
  const burstPoints = owned.variant === 'dayRa' ? struck : struck.map(({ x, y }) => ({ x, y }))
  for (const enemy of targets) strikeEnemy(world, enemy, { skill: owned, cast, damage: 0 })
  for (const { x, y } of burstPoints) queueBurst(world, owned, cast, x, y)
  if (hasEffect(owned, 'pierce')) releaseSwordWave(world, owned, cast)
  if (def.id === 'loiTrong') {
    queueEchoes(world, owned)
    queueReverseWave(world, owned)
  }
  return true
}

function releaseSwordWave(world: World, owned: OwnedSkill, cast: Cast): void {
  const { x, y } = world.hero
  const speed = reach(world, WAVE_SPEED)
  for (let index = 0; index < WAVE_SHOTS; index++) {
    const angle = (index / WAVE_SHOTS) * Math.PI * 2
    spawnShot(world, {
      owner: 'hero',
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 10,
      damage: 0,
      scale: 0.5,
      skill: owned,
      cast,
      remaining: WAVE_DURATION,
      pierce: Number.POSITIVE_INFINITY,
    })
  }
}
