import { foeAt, type SkillLook } from '../skillClips.ts'
import { firstThisTick } from '../skillMemory.ts'
import { fireHit, fireRing } from './strikes.ts'

const GUARD_PULSE_RADIUS = 42
const GUARD_PULSE = { lifeMs: 240, alpha: 0.52 }

export const cuuDuong: SkillLook = {
  contact(event, context) {
    const { memory, world } = context
    const burst = fireHit(foeAt(event, context), event.radius)
    if (!event.guarded || !firstThisTick(memory, 'lotusGuard', world.tick)) return [burst]
    return [burst, fireRing(world.hero, GUARD_PULSE_RADIUS, GUARD_PULSE)]
  },
}
