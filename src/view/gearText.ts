import { gearById } from '../data/gear'
import { GEAR_SETS } from '../data/gearSets'
import { ELEMENT_NAMES } from '../data/sects'
import type { GearSlot } from '../data/types'
import type { Worn } from '../rules/gear'
import { elementsOf, linkState, previousSlot, reachedTiers, setCounts, type LinkState } from '../rules/gearSets'
import { modifierText } from './statText'

export const SLOT_NAMES: Record<GearSlot, string> = {
  weapon: 'Vũ khí',
  robe: 'Áo',
  hat: 'Mũ',
  boots: 'Giày',
  charm: 'Trang sức',
}

export const LINK_NAMES: Record<LinkState, string> = { open: 'Mở', locked: 'Khóa', closed: 'Chưa mở' }

export interface HiddenLine {
  state: LinkState
  reason: string
  bonus: string
}

export function elementName(gearId: string): string {
  return ELEMENT_NAMES[gearById(gearId).element!]
}

export function hiddenLine(worn: Worn, slot: GearSlot): HiddenLine | null {
  const id = worn[slot]
  if (!id) return null
  const state = linkState(elementsOf(worn), slot)
  return { state, reason: `${LINK_NAMES[state]} (${linkReason(worn, slot, state)})`, bonus: modifierText(gearById(id).hidden!) }
}

function linkReason(worn: Worn, slot: GearSlot, state: LinkState): string {
  const source = previousSlot(slot)
  const from = worn[source]
  if (!from) return `trống ${SLOT_NAMES[source]}`
  const verb = { open: 'sinh', locked: 'khắc', closed: 'không sinh' }[state]
  return `${elementName(from)} ${verb} ${elementName(worn[slot]!)}`
}

export function setSummary(worn: Worn): string {
  const counts = setCounts(worn)
  return GEAR_SETS.filter((set) => counts[set.id])
    .map((set) => `${set.name} ${counts[set.id]}/${set.pieceIds.length}`)
    .join(' · ')
}

export interface ActiveSet {
  title: string
  tiers: string[]
}

export function activeSets(worn: Worn): ActiveSet[] {
  const counts = setCounts(worn)
  return GEAR_SETS.filter((set) => counts[set.id]).map((set) => ({
    title: `${set.name} ${counts[set.id]}/${set.pieceIds.length}`,
    tiers: reachedTiers(counts, set).map((tier) => `${tier.pieces}: ${tier.text}`),
  }))
}
