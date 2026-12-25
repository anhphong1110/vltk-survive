import { gearById } from '../data/gear'
import { GEAR_SETS, type GearSet } from '../data/gearSets'
import { GEAR_SLOTS, type GearSlot, type Stats } from '../data/types'
import type { Worn } from '../rules/gear'
import { evaluateGear, reachedTiers, setCounts } from '../rules/gearSets'
import { loadoutOf } from '../sim/loadout'
import type { Run } from '../sim/run'
import { elementName, hiddenLine, LINK_NAMES, SLOT_NAMES } from './gearText'
import { compareText } from './statText'

export type Tone = 'gain' | 'loss' | 'same' | 'off'

export interface PreviewSlot {
  item: string
  line: string
  tone: Tone
}

export interface PreviewSet {
  title: string
  tiers: { text: string; tone: Tone }[]
}

export interface GearPreview {
  title: string
  slots: PreviewSlot[]
  sets: PreviewSet[]
  stats: string[]
}

const TIER_PREFIX: Record<Tone, string> = { gain: 'Được', loss: 'Mất', same: 'Giữ', off: 'Chưa' }

export function wearing(worn: Worn, gearId: string): Worn {
  return { ...worn, [gearById(gearId).slot]: gearId }
}

export function gearShift(before: Worn, after: Worn): string {
  const tiers = changes(reachedKeys(before), reachedKeys(after))
  const lines = changes(openKeys(before), openKeys(after))
  const parts = [
    shiftText('Mốc', tiers),
    shiftText('Ẩn', lines),
  ].filter(Boolean)
  return parts.length ? parts.join(' · ') : 'Mốc, dòng ẩn không đổi'
}

function reachedKeys(worn: Worn): string[] {
  const counts = setCounts(worn)
  return GEAR_SETS.flatMap((set) => reachedTiers(counts, set).map((tier) => `${set.id}:${tier.pieces}`))
}

function openKeys(worn: Worn): string[] {
  return evaluateGear(worn).links.map((slot) => `${slot}:${worn[slot]}`)
}

function changes(before: string[], after: string[]) {
  return {
    gained: after.filter((key) => !before.includes(key)).length,
    lost: before.filter((key) => !after.includes(key)).length,
  }
}

function shiftText(name: string, { gained, lost }: { gained: number; lost: number }): string {
  const parts = [gained ? `+${gained}` : '', lost ? `−${lost}` : ''].filter(Boolean)
  return parts.length ? `${name} ${parts.join(' ')}` : ''
}

export function gearPreview(run: Run, index: number): GearPreview {
  const offer = run.shop!.offers[index]
  const gear = gearById(offer.gearId)
  const after = wearing(run.worn, gear.id)
  return {
    title: `Xem trước: ${gear.name} · ${offer.price} vàng`,
    slots: GEAR_SLOTS.map((slot) => previewSlot(run.worn, after, slot)),
    sets: GEAR_SETS.map((set) => previewSet(run.worn, after, set)).filter((set) => set !== null),
    stats: statChanges(loadoutOf(run).build.stats, loadoutOf({ ...run, worn: after }).build.stats),
  }
}

function previewSlot(before: Worn, after: Worn, slot: GearSlot): PreviewSlot {
  const named = (id?: string) => (id ? `${gearById(id).name} (${elementName(id)})` : 'trống')
  const swapped = before[slot] !== after[slot]
  const item = `${SLOT_NAMES[slot]} · ${swapped ? `${named(before[slot])} → ` : ''}${named(after[slot])}`
  const old = hiddenLine(before, slot)
  const next = hiddenLine(after, slot)
  if (!next) return { item, line: 'Ẩn: chưa mặc', tone: 'off' }
  const wasOpen = old?.state === 'open'
  const isOpen = next.state === 'open'
  const tone = isOpen && (swapped || !wasOpen) ? 'gain' : wasOpen && (swapped || !isOpen) ? 'loss' : 'same'
  if (swapped) {
    const lost = old ? `${LINK_NAMES[old.state]} ${old.bonus}` : 'trống'
    return { item, line: `Ẩn: ${lost} → ${next.reason} · ${next.bonus}`, tone }
  }
  const moved = old && old.state !== next.state ? `${LINK_NAMES[old.state]} → ` : ''
  return { item, line: `Ẩn: ${moved}${next.reason} · ${next.bonus}`, tone }
}

function previewSet(before: Worn, after: Worn, set: GearSet): PreviewSet | null {
  const [was, now] = [setCounts(before), setCounts(after)]
  const from = was[set.id] ?? 0
  const to = now[set.id] ?? 0
  if (from === 0 && to === 0) return null
  const count = from === to ? `${to}` : `${from} → ${to}`
  return {
    title: `${set.name} ${count}/${set.pieceIds.length}`,
    tiers: set.tiers.map((tier) => {
      const had = from >= tier.pieces
      const has = to >= tier.pieces
      const tone: Tone = had && has ? 'same' : has ? 'gain' : had ? 'loss' : 'off'
      return { text: `${TIER_PREFIX[tone]} · ${tier.pieces}: ${tier.text}`, tone }
    }),
  }
}

function statChanges(before: Stats, after: Stats): string[] {
  return (Object.keys(after) as (keyof Stats)[])
    .filter((stat) => Math.abs(after[stat] - before[stat]) > 1e-9)
    .map((stat) => compareText({ stat, from: before[stat], to: after[stat] }))
}
