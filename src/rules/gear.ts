import { gearById, gearPrice } from '../data/gear'
import type { GearDef, GearSlot, Stats } from '../data/types'

export type Worn = Partial<Record<GearSlot, string>>

export interface StatChange {
  stat: keyof Stats
  from: number
  to: number
}

export function compareGear(next: GearDef, worn: GearDef | null): StatChange[] {
  const before: Partial<Stats> = worn?.modifiers ?? {}
  const stats = Object.keys({ ...before, ...next.modifiers }) as (keyof Stats)[]
  return stats.map((stat) => ({ stat, from: before[stat] ?? 0, to: next.modifiers[stat] ?? 0 }))
}

export function wornAt(worn: Worn, slot: GearSlot): GearDef | null {
  const id = worn[slot]
  return id ? gearById(id) : null
}

export function refundFor(worn: Worn, slot: GearSlot): number {
  const old = wornAt(worn, slot)
  return old ? Math.floor(gearPrice(old.rarity) / 2) : 0
}
