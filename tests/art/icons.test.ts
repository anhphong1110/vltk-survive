import { existsSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { ICON_IDS, iconFile, type IconGroup } from '../../src/art/iconIndex.ts'
import { artFiles } from '../../src/art/manifest.ts'
import { ELEMENTS } from '../../src/contracts/elements.ts'
import { GEM_TIERS, gemId, LEGENDARY_EFFECTS } from '../../src/contracts/gear.ts'
import { PICKUP_KINDS } from '../../src/contracts/simEvents.ts'
import { SECT_SPECS, SECTS } from '../../src/contracts/skills.ts'
import { ELITE_AFFIX_SPECS } from '../../src/data/enemies/affixes.ts'
import { EVENT_SPECS } from '../../src/data/events.ts'
import { MANUAL_SPECS } from '../../src/data/gear/manuals.ts'
import { POTION_CATALOG } from '../../src/data/gear/potions.ts'
import { RELIC_SPECS } from '../../src/data/gear/relics.ts'
import { REGULAR_TEMPLATE_SPECS, SET_TEMPLATE_SPECS } from '../../src/data/gear/templates.ts'

const CORE_IDS: Readonly<Record<IconGroup, readonly string[]>> = {
  skills: SECTS.flatMap((sect) => [...SECT_SPECS[sect].activeSkills, ...SECT_SPECS[sect].buffSkills]),
  gear: [...REGULAR_TEMPLATE_SPECS, ...SET_TEMPLATE_SPECS].map((spec) => spec.defId),
  legendary: LEGENDARY_EFFECTS,
  manual: MANUAL_SPECS.map((spec) => spec.id),
  potion: POTION_CATALOG.map((spec) => spec.id),
  relic: RELIC_SPECS.map((spec) => spec.id),
  event: EVENT_SPECS.map((spec) => spec.id),
  gem: ELEMENTS.flatMap((element) => GEM_TIERS.map((tier) => gemId(element, tier))),
  pickup: PICKUP_KINDS,
  affix: ELITE_AFFIX_SPECS.map((spec) => spec.id),
}

describe('painted icons', () => {
  test('list exactly what the game data names, each with its file', () => {
    expect(Object.keys(ICON_IDS).sort()).toEqual(Object.keys(CORE_IDS).sort())
    for (const group of Object.keys(CORE_IDS) as IconGroup[]) {
      const files = CORE_IDS[group].map((id) => iconFile({ group, id }))
      expect(ICON_IDS[group].map((id) => iconFile({ group, id })).sort(), group).toEqual([...files].sort())
      expect(files.filter((file) => !existsSync(`public/assets/art/${file}`)), group).toEqual([])
    }
  })

  test('hold the battle only for what Phaser draws', () => {
    expect(artFiles().filter((file) => file.startsWith('icons/')).sort()).toEqual(
      PICKUP_KINDS.map((id) => iconFile({ group: 'pickup', id })).sort())
  })
})
