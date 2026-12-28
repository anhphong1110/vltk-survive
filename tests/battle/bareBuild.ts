import type { HeroBuild } from '../../src/shell/battleRenderer.ts'

export const bareBuild = (learned: Partial<HeroBuild> = {}): HeroBuild => ({
  activeSkills: [],
  buffSkills: [],
  gear: { legendaryEffectIds: [], weaponElement: null },
  manualIds: [],
  ...learned,
})
