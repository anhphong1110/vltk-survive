import { gearById } from '../data/gear'
import { GEAR_SETS, type GearEffectId, type GearSet, type SetTier } from '../data/gearSets'
import { GEAR_SLOTS, type Element, type GearSlot, type Stats } from '../data/types'
import { generates, overcomes } from './elements'
import type { Worn } from './gear'

export type LinkState = 'open' | 'locked' | 'closed'

export type Elements = Partial<Record<GearSlot, Element>>

export interface GearBonuses {
  counts: Record<string, number>
  links: GearSlot[]
  stats: Partial<Stats>
  effects: GearEffectId[]
}

export function previousSlot(slot: GearSlot): GearSlot {
  const index = GEAR_SLOTS.indexOf(slot)
  return GEAR_SLOTS[(index + GEAR_SLOTS.length - 1) % GEAR_SLOTS.length]
}

export function linkState(elements: Elements, slot: GearSlot): LinkState {
  const own = elements[slot]
  const from = elements[previousSlot(slot)]
  if (!own || !from) return 'closed'
  if (generates(from, own)) return 'open'
  return overcomes(from, own) ? 'locked' : 'closed'
}

export function activeLinks(elements: Elements): GearSlot[] {
  return GEAR_SLOTS.filter((slot) => linkState(elements, slot) === 'open')
}

export function elementsOf(worn: Worn): Elements {
  return Object.fromEntries(GEAR_SLOTS.flatMap((slot) => {
    const id = worn[slot]
    return id ? [[slot, gearById(id).element]] : []
  }))
}

export function setCounts(worn: Worn): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const id of Object.values(worn)) {
    const { setId } = gearById(id)
    if (setId) counts[setId] = (counts[setId] ?? 0) + 1
  }
  return counts
}

export function reachedTiers(counts: Record<string, number>, set: GearSet): SetTier[] {
  return set.tiers.filter((tier) => (counts[set.id] ?? 0) >= tier.pieces)
}

export function evaluateGear(worn: Worn): GearBonuses {
  const counts = setCounts(worn)
  const tiers = GEAR_SETS.flatMap((set) => reachedTiers(counts, set))
  const links = activeLinks(elementsOf(worn))
  const hidden = links.map((slot) => gearById(worn[slot]!).hidden)
  return {
    counts,
    links,
    stats: sumStats([...tiers.map((tier) => tier.stats), ...hidden]),
    effects: tiers.flatMap((tier) => tier.effect ?? []),
  }
}

function sumStats(parts: (Partial<Stats> | undefined)[]): Partial<Stats> {
  const total: Partial<Stats> = {}
  for (const part of parts) {
    for (const [key, value] of Object.entries(part ?? {})) {
      const stat = key as keyof Stats
      total[stat] = (total[stat] ?? 0) + value
    }
  }
  return total
}
