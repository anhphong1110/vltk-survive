import { SONG_DAO } from '../data/relics'
import { skillById } from '../data/skills'
import type { Behavior } from '../data/types'
import type { OwnedSkill } from '../rules/build'
import { countdown } from './arena'
import { BEHAVIORS } from './behaviors'
import { castInterval } from './behaviors/shared'
import { repeatOf } from './cast'
import { cooldownScaleOf } from './variants'
import type { World } from './world'

// Orbits, summons and guards persist, so casting them again only refreshes them.
const REPEATABLE: readonly Behavior[] = ['nova', 'projectile', 'boomerang', 'chain', 'zone', 'strike', 'pull']

export function stepSkills(world: World): void {
  world.skills.forEach((owned, slot) => {
    if (world.status !== 'fighting') return
    world.cooldowns[slot] = countdown(world.cooldowns[slot])
    if (world.cooldowns[slot] > 0) return
    const def = skillById(owned.skillId)
    const level = def.levels[owned.level - 1]
    if (!BEHAVIORS[def.behavior](world, owned, def, level)) return
    world.cooldowns[slot] = castInterval(world, level) * cooldownScaleOf(owned)
    repeatSkill(world, owned)
  })
}

export function repeatSkill(world: World, skill: OwnedSkill): void {
  const def = skillById(skill.skillId)
  if (!world.relics.includes('songDaoKhuyet') || !REPEATABLE.includes(def.behavior)) return
  if (world.rng.next() >= SONG_DAO.chance) return
  BEHAVIORS[def.behavior](world, repeatOf(skill), def, def.levels[skill.level - 1])
}
