import type { SectId } from '../types'

export const SLOT_IDS = ['root', 'sharedBuff', 'skillA', 'skillB', 'buffA', 'buffB', 'perkA', 'perkB', 'ultimate'] as const

export type SlotId = (typeof SLOT_IDS)[number]

export type SlotKind = 'skill' | 'buff' | 'perk' | 'ultimate'

export const SLOT_KIND: Record<SlotId, SlotKind> = {
  root: 'skill',
  sharedBuff: 'buff',
  skillA: 'skill',
  skillB: 'skill',
  buffA: 'buff',
  buffB: 'buff',
  perkA: 'perk',
  perkB: 'perk',
  ultimate: 'ultimate',
}

export const SLOT_PRICES: Record<SlotKind, { base: number; growth: number }> = {
  skill: { base: 60, growth: 1.26 },
  buff: { base: 100, growth: 1.5 },
  perk: { base: 350, growth: 1.35 },
  ultimate: { base: 600, growth: 1.07 },
}

export interface TreeDef {
  sect: SectId
  lanes: { a: string; b: string }
  nodes: Record<SlotId, string>
}
