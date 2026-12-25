import { MANUAL_WAVES, MANUALS } from '../../../src/data/manuals'
import { GEAR_SETS, type GearSet } from '../../../src/data/gearSets'
import { gearById, GEAR } from '../../../src/data/gear'
import { relicById } from '../../../src/data/relics'
import type { GearSlot, RelicId } from '../../../src/data/types'
import type { VariantId } from '../../../src/data/variants'
import type { OwnedSkill } from '../../../src/rules/build'
import type { Worn } from '../../../src/rules/gear'
import { evaluateGear, reachedTiers, setCounts } from '../../../src/rules/gearSets'
import { isEligible } from '../../../src/rules/manuals'

export interface Journey {
  worn: Worn
  relics: string[]
  manuals: string[]
  claimed: number[]
  learned: string[]
  marked: boolean
  run: number
  coins: number
  found: string[]
  activated: string[]
}

export interface Known {
  skills: readonly string[]
  buffs: number
  variants: readonly VariantId[]
}

export interface Manual {
  id: string
  name: string
  effect: string
  condition: string
}

export type SetStatus = 'missing' | 'collected' | 'activated'

export const CAMPAIGN_MANUAL_WAVES = MANUAL_WAVES
const OFFER_SIZE = 3

export const ALL_MANUALS = MANUALS

const owned = ({ skills, variants }: Known): OwnedSkill[] =>
  skills.map(skillId => ({ skillId, level: 1, variant: skillId === 'lienLoi' && variants.includes('loiAn') ? 'loiAn' : undefined }))

export function manualOffer(wave: number, taken: readonly string[], known: Known): Manual[] {
  const turn = CAMPAIGN_MANUAL_WAVES.indexOf(wave)
  if (turn < 0) return []
  const eligible = ALL_MANUALS.filter(m => !taken.includes(m.id) && isEligible(m.id, owned(known), known.buffs > 0))
  const start = (turn * OFFER_SIZE) % Math.max(1, eligible.length)
  return [...eligible.slice(start), ...eligible.slice(0, start)].slice(0, OFFER_SIZE)
}

const union = (list: readonly string[], added: readonly string[]) => [...new Set([...list, ...added])]

export function wear(journey: Journey, id: string): Journey {
  const worn = { ...journey.worn, [gearById(id).slot]: id }
  const counts = setCounts(worn)
  const complete = GEAR_SETS.filter(set => counts[set.id] === set.pieceIds.length).map(set => set.id)
  return { ...journey, worn, found: union(journey.found, [id]), activated: union(journey.activated, complete) }
}

function tierTexts(worn: Worn): string[] {
  const counts = setCounts(worn)
  return GEAR_SETS.flatMap(set => reachedTiers(counts, set).map(tier => `${set.name} ${tier.pieces} món: ${tier.text}`))
}

const without = <T>(list: readonly T[], other: readonly T[]) => list.filter(item => !other.includes(item))

export function previewSwap(worn: Worn, id: string) {
  const next: Worn = { ...worn, [gearById(id).slot]: id }
  const [before, after] = [evaluateGear(worn).links, evaluateGear(next).links]
  return {
    worn: next,
    gained: without(tierTexts(next), tierTexts(worn)),
    lost: without(tierTexts(worn), tierTexts(next)),
    opened: without<GearSlot>(after, before),
    closed: without<GearSlot>(before, after),
  }
}

export const replay = ({ found, activated, run }: Journey): Journey => ({
  worn: {},
  relics: [],
  manuals: [],
  claimed: [],
  learned: [],
  marked: false,
  coins: 0,
  run: run + 1,
  found,
  activated,
})

export function claimManual(journey: Journey, wave: number, id: string): Journey {
  if (journey.claimed.includes(wave)) return journey
  return {
    ...journey,
    manuals: [...journey.manuals, id].slice(-CAMPAIGN_MANUAL_WAVES.length),
    claimed: [...journey.claimed, wave],
  }
}

export function restock(stock: readonly string[], locked: ReadonlySet<string>, cursor: number) {
  const next = [...stock]
  const shown = new Set(stock)
  for (const [slot, id] of next.entries()) {
    if (locked.has(id)) continue
    let offer = id
    while (shown.has(offer)) offer = GEAR[(cursor++ * 7 + 1) % GEAR.length]!.id
    shown.add(offer)
    next[slot] = offer
  }
  return { stock: next, cursor }
}

export function relicUse(id: RelicId): string {
  if (id === 'matNaVoDien') return 'Kỷ vật trong hành trình này.'
  return relicById(id).description
}

export function setStatus(setId: GearSet['id'], journey: Journey): SetStatus {
  if (journey.activated.includes(setId)) return 'activated'
  const set = GEAR_SETS.find(s => s.id === setId)!
  return set.pieceIds.every(id => journey.found.includes(id)) ? 'collected' : 'missing'
}
