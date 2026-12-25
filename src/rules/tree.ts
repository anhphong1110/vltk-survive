import { buffById, type BuffId } from '../data/buffs'
import { perkById, type PerkId } from '../data/perks'
import { SLOT_IDS, SLOT_KIND, SLOT_PRICES, type SlotId, type TreeDef } from '../data/trees/types'
import type { Variants } from '../data/variants'
import type { Build, OwnedSkill } from './build'
import { MAX_SKILL_RANK, type SkillRank } from './form'

export type Learned = Record<string, number>

export interface Requirement {
  slots: SlotId[]
  level: number
}

export interface SlotStatus {
  level: number
  max: number
  cost: number | null
  missing: Requirement[]
  canLearn: boolean
}

const REQUIREMENTS: Record<SlotId, Requirement[]> = {
  root: [],
  sharedBuff: [{ slots: ['root'], level: 2 }],
  skillA: [{ slots: ['root'], level: 4 }],
  skillB: [{ slots: ['root'], level: 4 }],
  buffA: [{ slots: ['skillA'], level: 4 }],
  buffB: [{ slots: ['skillB'], level: 4 }],
  perkA: [{ slots: ['buffA'], level: 2 }],
  perkB: [{ slots: ['buffB'], level: 2 }],
  ultimate: [{ slots: ['perkA', 'perkB'], level: 2 }],
}

export function requirementsOf(slot: SlotId): Requirement[] {
  return REQUIREMENTS[slot].map(({ slots, level }) => ({ slots: [...slots], level }))
}

const PRICE_STEP = 5

export function upgradeCost(slot: SlotId, level: number): number {
  const { base, growth } = SLOT_PRICES[SLOT_KIND[slot]]
  return Math.round((base * growth ** level) / PRICE_STEP) * PRICE_STEP
}

export function treeCost(tree: TreeDef): number {
  let total = 0
  for (const slot of SLOT_IDS) {
    for (let level = startingLevel(slot); level < maxLevel(tree, slot); level++) total += upgradeCost(slot, level)
  }
  return total
}

export function slotStatus(tree: TreeDef, slot: SlotId, learned: Learned, exp: number): SlotStatus {
  const level = levelOf(learned, slot)
  const max = maxLevel(tree, slot)
  const cost = level < max ? upgradeCost(slot, level) : null
  const missing = requirementsOf(slot).filter((need) => !need.slots.some((other) => levelOf(learned, other) >= need.level))
  return { level, max, cost, missing, canLearn: cost !== null && missing.length === 0 && exp >= cost }
}

export function learnSlot(tree: TreeDef, slot: SlotId, learned: Learned, exp: number): { learned: Learned; exp: number } | null {
  const { level, cost, canLearn } = slotStatus(tree, slot, learned, exp)
  return canLearn ? { learned: { ...learned, [slot]: level + 1 }, exp: exp - cost! } : null
}

export function skillsOf(tree: TreeDef, learned: Learned, variants: Variants = {}): OwnedSkill[] {
  const slots: SlotId[] = ['root', 'skillA', 'skillB', 'ultimate']
  return slots.flatMap((slot) => {
    const level = levelOf(learned, slot)
    const variant = variants[slot]
    if (level === 0) return []
    const owned: OwnedSkill = { skillId: tree.nodes[slot], level: level as SkillRank }
    return [variant ? { ...owned, variant } : owned]
  })
}

export function perksOf(tree: TreeDef, learned: Learned): Build['perks'] {
  return Object.fromEntries(learnedNodes(tree, learned, ['perkA', 'perkB']).map(({ id, level }) => [id as PerkId, level]))
}

export function buffsOf(tree: TreeDef, learned: Learned): { id: BuffId; level: number }[] {
  const slots: SlotId[] = ['sharedBuff', 'buffA', 'buffB']
  return learnedNodes(tree, learned, slots).map(({ id, level }) => ({ id: id as BuffId, level }))
}

function learnedNodes(tree: TreeDef, learned: Learned, slots: SlotId[]): { id: string; level: number }[] {
  return slots
    .map((slot) => ({ id: tree.nodes[slot], level: levelOf(learned, slot) }))
    .filter((node) => node.level > 0)
}

function levelOf(learned: Learned, slot: SlotId): number {
  return Math.max(learned[slot] ?? 0, startingLevel(slot))
}

function startingLevel(slot: SlotId): number {
  return slot === 'root' ? 1 : 0
}

function maxLevel(tree: TreeDef, slot: SlotId): number {
  const kind = SLOT_KIND[slot]
  if (kind === 'buff') return buffById(tree.nodes[slot] as BuffId).values.length
  if (kind === 'perk') return perkById(tree.nodes[slot] as PerkId).values.length
  return MAX_SKILL_RANK
}
