import { expect } from 'vitest'
import { VFX_SHEETS, type SheetName } from '../../src/art/effects/vfxSheets.ts'
import type { gearClips } from '../../src/battle/effects/gearEffects.ts'
import type { EffectContext } from '../../src/battle/effects/effectTypes.ts'
import type { EffectPlayer } from '../../src/battle/effects/effectPlayer.ts'
import { createSkillMemory } from '../../src/battle/effects/skillMemory.ts'
import { LEGENDARY_EFFECTS, type LegendaryEffectId } from '../../src/contracts/gear.ts'
import type { ElementId } from '../../src/contracts/elements.ts'
import { createWorldSnapshot } from '../../src/contracts/snapshot.ts'
import { recordLayers } from './recorder.ts'

export type GearEvent = Parameters<typeof gearClips>[0]

export const EVENT_AT = { x: 300, z: 140 }
export const HERO_AT = { x: 200, z: 100 }
const ON_HERO: ReadonlySet<LegendaryEffectId> = new Set([
  'doanHonDao',
  'giapVayDong',
  'huyetTamY',
  'muLongHac',
  'ungCuoiGio',
  'ngocBoiSongNgu',
])

export const legendary = (effectId: LegendaryEffectId, at = ON_HERO.has(effectId) ? HERO_AT : EVENT_AT): GearEvent =>
  ({ type: 'legendaryTriggered', effectId, ...at })

export const sheetClipOf = (sheet: SheetName, radius: number) => ({
  sheet,
  width: expect.closeTo((VFX_SHEETS[sheet].width * radius) / VFX_SHEETS[sheet].radius),
})

export function contextOf(
  overrides: Partial<EffectContext> = {},
  weaponElement: ElementId | null = 'kim',
): EffectContext {
  const world = createWorldSnapshot()
  world.hero.x = world.hero.previousX = HERO_AT.x
  world.hero.z = world.hero.previousZ = HERO_AT.z
  world.hero.hp = world.hero.maxHp = 100
  const memory = createSkillMemory()
  memory.lastImpactRadius = 80
  return {
    world,
    build: {
      activeSkills: [],
      buffSkills: [],
      gear: { legendaryEffectIds: [...LEGENDARY_EFFECTS], weaponElement },
      manualIds: [],
    },
    quality: 'medium',
    reducedMotion: false,
    memory,
    ...overrides,
  }
}

export function drawAt(player: EffectPlayer, context: EffectContext, nowMs: number, lowGraphics = false) {
  const record = recordLayers()
  player.draw(record.layers, {
    nowMs,
    alpha: 1,
    world: context.world,
    warnings: [],
    lean: lowGraphics,
    lowGraphics,
    reducedMotion: false,
    reduceFlash: false,
  })
  return record.drawn('air')
}
