import { skillById } from '../data/skills'
import { countdown } from './arena'
import { BEHAVIORS } from './behaviors'
import { castInterval } from './behaviors/shared'
import { cooldownScaleOf } from './variants'
import type { World } from './world'

export function stepSkills(world: World): void {
  world.skills.forEach((owned, slot) => {
    if (world.status !== 'fighting') return
    world.cooldowns[slot] = countdown(world.cooldowns[slot])
    if (world.cooldowns[slot] > 0) return
    const def = skillById(owned.skillId)
    const level = def.levels[owned.level - 1]
    if (BEHAVIORS[def.behavior](world, owned, def, level)) world.cooldowns[slot] = castInterval(world, level) * cooldownScaleOf(owned)
  })
}
