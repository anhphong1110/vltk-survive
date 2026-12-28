import { equippedLegendaryEffects, findGear } from '../rules/gearInventory.ts'
import type { Run } from '../sim/run.ts'
import type { HeroBuild } from './battleRenderer.ts'

export function heroBuildOf({ hero, inventory, journey }: Pick<Run, 'hero' | 'inventory' | 'journey'>): HeroBuild {
  const weapon = inventory.equipped.weapon
  return {
    activeSkills: hero.activeSkills,
    buffSkills: hero.buffSkills,
    gear: {
      legendaryEffectIds: [...equippedLegendaryEffects(inventory)],
      weaponElement: weapon === null ? null : (findGear(inventory, weapon)?.element ?? null),
    },
    manualIds: journey.manualIds,
  }
}
