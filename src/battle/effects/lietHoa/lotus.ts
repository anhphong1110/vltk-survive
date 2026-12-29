import { FIXED_DT_SECONDS } from '../../../contracts/constants.ts'
import type { WorldSnapshot } from '../../../contracts/snapshot.ts'
import { ORBIT_PERIOD_SECONDS } from '../../../sim/skills/delivery/orbit.ts'
import type { FoeBody } from '../../draw/foeSightings.ts'
import type { EffectContext } from '../effectTypes.ts'
import { struckFoe, type SkillLook } from '../skillClips.ts'
import { firstThisTick, recordOf, type CastRecord } from '../skillMemory.ts'
import { skillDelivery, skillEffect } from '../skillVfxCatalog.ts'
import { fireHit, fireRing } from './strikes.ts'

const GUARD_PULSE_RADIUS = 42
const GUARD_PULSE = { lifeMs: 240, alpha: 0.52 }
const REMEMBERED_CASTS = 4
const TURN = Math.PI * 2
const RADIANS_PER_TICK = (TURN / ORBIT_PERIOD_SECONDS) * FIXED_DT_SECONDS

interface Slash {
  period: number
  drift: number
}

// Blades slash on the cast tick, then one tick short of every orbit tick.
function slashNow({ variant }: CastRecord, { world, memory }: EffectContext): Slash | undefined {
  const delivery = skillDelivery('cuuDuongLienHoa', variant)
  if (delivery?.kind !== 'orbit') return undefined
  const period = Math.round(delivery.tickSeconds / FIXED_DT_SECONDS)
  for (const cast of memory.lotusCasts) {
    const age = world.tick - cast
    if (age === 0) return { period, drift: RADIANS_PER_TICK }
    if (age > 0 && age % period === period - 1) return { period, drift: 0 }
  }
  return undefined
}

function bloomSlots({ projectiles, effectKinds }: Readonly<WorldSnapshot>): number[] {
  return Array.from({ length: projectiles.count }, (_, slot) => slot).filter((slot) =>
    projectiles.passive[slot] === 1 && projectiles.radius[slot]! > 0 &&
    effectKinds[projectiles.kindIndex[slot]!] === 'cuuDuongLienHoa')
}

function isSwept(foe: FoeBody, { period, drift }: Slash, blooms: number[], world: Readonly<WorldSnapshot>): boolean {
  const { hero, projectiles } = world
  const dx = foe.x - hero.x
  const dz = foe.z - hero.z
  const gap = Math.hypot(dx, dz)
  return blooms.some((slot) => {
    const bladeX = projectiles.x[slot]! - hero.x
    const bladeZ = projectiles.z[slot]! - hero.z
    const orbit = Math.hypot(bladeX, bladeZ)
    const reach = projectiles.radius[slot]! + foe.radius
    if (Math.abs(gap - orbit) > reach) return false
    const cosine = (gap * gap + orbit * orbit - reach * reach) / (2 * gap * orbit)
    const halfWidth = Math.acos(Math.max(-1, Math.min(1, cosine)))
    const lead = Math.atan2(bladeZ, bladeX) - drift
    const behind = (((lead - Math.atan2(dz, dx) + halfWidth) % TURN) + TURN) % TURN
    return behind <= RADIANS_PER_TICK * period + 2 * halfWidth
  })
}

export const cuuDuong: SkillLook = {
  landed(_area, { tick }, { memory }) {
    memory.lotusCasts.push(tick)
    if (memory.lotusCasts.length > REMEMBERED_CASTS) memory.lotusCasts.shift()
    return []
  },
  damaged(event, context) {
    const { memory, build, world } = context
    const record = recordOf(memory, build, 'cuuDuongLienHoa')
    const slash = slashNow(record, context)
    if (!slash) return []
    const bodies = memory.foes.bodies(world)
    const foe = bodies.find(({ uid }) => uid === event.enemyUid)
    if (!foe) return []
    const contact = skillEffect('cuuDuongLienHoa', record.variant, 'contactBlast')!.radius * record.radiusScale
    const blooms = bloomSlots(world)
    const caught = bodies.some((center) =>
      Math.hypot(center.x - foe.x, center.z - foe.z) <= contact + foe.radius && isSwept(center, slash, blooms, world))
    if (!caught || !firstThisTick(memory, `lotus:${event.enemyUid}`, world.tick)) return []
    const guards = foe.elite && skillEffect('cuuDuongLienHoa', record.variant, 'eliteShield') !== undefined &&
      isSwept(foe, slash, blooms, world) && firstThisTick(memory, 'lotusGuard', world.tick)
    return [
      fireHit(struckFoe(event, context), contact),
      ...(guards ? [fireRing(world.hero, GUARD_PULSE_RADIUS, GUARD_PULSE)] : []),
    ]
  },
}
