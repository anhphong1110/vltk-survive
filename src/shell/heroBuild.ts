import { equippedLegendaryEffects, findGear } from '../rules/gearInventory.ts'
import type { Run } from '../sim/run.ts'
import type { HeroBuild } from './battleRenderer.ts'

export function createHeroBuildCache() {
  let build: HeroBuild | null = null
  let builtFrom: Run['inventory'] | null = null
  return (run: Pick<Run, 'hero' | 'inventory' | 'journey'>): HeroBuild => {
    const { hero, inventory, journey } = run
    const current = build !== null && builtFrom === inventory && build.activeSkills === hero.activeSkills
      && build.buffSkills === hero.buffSkills && build.manualIds === journey.manualIds
    if (current) return build!
    builtFrom = inventory
    return (build = heroBuildOf(run))
  }
}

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
