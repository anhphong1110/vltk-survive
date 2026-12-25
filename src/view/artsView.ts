import { buffById, BUFF_COOLDOWN, BUFF_DURATION, type BuffDef, type BuffId } from '../data/buffs'
import { perkById, type PerkId } from '../data/perks'
import { skillById } from '../data/skills'
import type { Level3Effect } from '../data/types'
import { SLOT_IDS, SLOT_KIND, type SlotId, type TreeDef } from '../data/trees/types'
import { variantById, variantsOf, type VariantDef } from '../data/variants'
import type { Side } from '../rules/buffs'
import { FORM_RANKS, VARIANT_RANK } from '../rules/form'
import { slotStatus, requirementsOf, type Requirement } from '../rules/tree'
import { bindBuff, learn, undoLearn } from '../sim/arts'
import { BURST_SCALE } from '../sim/blasts'
import { loadoutOf } from '../sim/loadout'
import type { Run } from '../sim/run'
import { formatNumber } from './statText'

export type SlotState = 'locked' | 'open' | 'learned' | 'maxed'

export interface ArtsSlotView {
  slot: SlotId
  id: string
  level: number
  state: SlotState
  name: string
  kind: string
  description: string
  rank: string
  current: string | null
  next: string | null
  cost: number | null
  missing: string | null
  canLearn: boolean
  variant: VariantDef | null
  options: (VariantDef & { chosen: boolean })[]
  pick: 'learn' | 'switch' | 'view' | null
  bound: Side | null
  canBind: [boolean, boolean]
}

export interface ArtsLink {
  from: SlotId
  to: SlotId
  open: boolean
}

export interface ArtsView {
  wave: number
  exp: number
  gold: number
  lanes: TreeDef['lanes']
  slots: ArtsSlotView[]
  links: ArtsLink[]
  undo: { slot: SlotId; label: string } | null
}

const EFFECT_NAMES: Record<Level3Effect, string> = {
  burn: 'đốt cháy',
  poison: 'gây độc',
  slow: 'làm chậm',
  knockback: 'đẩy lùi',
  leech: 'hút máu',
  pierce: 'xuyên',
}

const BUFF_EFFECTS: Record<BuffDef['stat'], (value: number) => string> = {
  damage: (value) => `Sát thương +${value}%`,
  attackSpeed: (value) => `Tốc đánh +${value}%`,
  guard: (value) => `Giảm sát thương nhận ${value}%`,
}

export function artsView(run: Run): ArtsView {
  const { tree } = loadoutOf(run)
  const slots = SLOT_IDS.map((slot) => slotView(run, tree, slot))
  return {
    wave: run.wave,
    exp: run.exp,
    gold: run.gold,
    lanes: tree.lanes,
    slots,
    links: links(slots),
    undo: undoStep(run, tree),
  }
}

function links(slots: ArtsSlotView[]): ArtsLink[] {
  const levelOf = (slot: SlotId) => slots.find((each) => each.slot === slot)!.level
  return SLOT_IDS.flatMap((to) =>
    requirementsOf(to).flatMap((need) => need.slots.map((from) => ({ from, to, open: levelOf(from) >= need.level }))),
  )
}

function undoStep(run: Run, tree: TreeDef): ArtsView['undo'] {
  const before = undoLearn(run)
  if (!before) return null
  const slot = SLOT_IDS.find((each) => before.learned[each] !== run.learned[each])!
  return { slot, label: `Hoàn lại ${identity(slot, tree.nodes[slot]).name} cấp ${run.learned[slot]}` }
}

function stateOf(level: number, max: number, locked: boolean): SlotState {
  if (level >= max) return 'maxed'
  if (level > 0) return 'learned'
  return locked ? 'locked' : 'open'
}

function slotView(run: Run, tree: TreeDef, slot: SlotId): ArtsSlotView {
  const { level, max, cost, missing } = slotStatus(tree, slot, run.learned, run.exp)
  const id = tree.nodes[slot]
  const effectAt = (rank: number) => effectText(slot, id, rank)
  return {
    slot,
    id,
    level,
    state: stateOf(level, max, missing.length > 0),
    ...identity(slot, id),
    rank: `${level}/${max}`,
    current: level > 0 ? effectAt(level) : null,
    next: level < max ? effectAt(level + 1) : null,
    cost,
    missing: missing.length > 0 ? missing.map((need) => requirementText(tree, need)).join(' · ') : null,
    ...choosing(run, slot, id, level),
    ...binding(run, slot, id),
  }
}

function choosing(run: Run, slot: SlotId, id: string, level: number): Pick<ArtsSlotView, 'canLearn' | 'variant' | 'options' | 'pick'> {
  const offered = variantsOf(id)
  const chosen = run.variants[slot]
  const options = offered.map((variant) => ({ ...variant, chosen: variant.id === chosen }))
  const needsChoice = offered.length > 0 && level === VARIANT_RANK - 1
  const canLearn = learn(run, slot, needsChoice ? offered[0].id : undefined) !== null
  const variant = chosen ? variantById(chosen) : null
  if (offered.length === 0) return { canLearn, variant, options, pick: null }
  if (needsChoice && canLearn) return { canLearn, variant, options, pick: 'learn' }
  return { canLearn, variant, options, pick: variant && run.training ? 'switch' : 'view' }
}

function identity(slot: SlotId, id: string): { name: string; kind: string; description: string } {
  const kind = SLOT_KIND[slot]
  if (kind === 'buff') return { kind: 'Buff', ...named(buffById(id as BuffId)) }
  if (kind === 'perk') return { kind: 'Cường hóa', ...named(perkById(id as PerkId)) }
  const label = kind === 'ultimate' ? 'Tuyệt chiêu' : slot === 'root' ? 'Chiêu gốc' : 'Chiêu'
  return { kind: label, ...named(skillById(id)) }
}

function named({ name, description }: { name: string; description: string }) {
  return { name, description }
}

function effectText(slot: SlotId, id: string, level: number): string {
  const kind = SLOT_KIND[slot]
  if (kind === 'buff') return buffText(buffById(id as BuffId), level)
  if (kind === 'perk') return perkText(id as PerkId, level)
  return skillText(id, level)
}

function buffText({ stat, values }: BuffDef, level: number): string {
  return `${BUFF_EFFECTS[stat](values[level - 1])} trong ${BUFF_DURATION} giây · hồi ${BUFF_COOLDOWN} giây`
}

function perkText(id: PerkId, level: number): string {
  const { scale, count } = perkById(id).values[level - 1]
  const action = id === 'duAm' ? `Dội lại ${count} lần` : `Gọi ${count} tia sét`
  return `${action}, ${Math.round(scale * 100)}% sát thương`
}

function skillText(id: string, level: number): string {
  const { levels, level3Effect } = skillById(id)
  const { damage, cooldown, radius, count } = levels[level - 1]
  const parts = [
    `Sát thương ${formatNumber(damage)}`,
    `hồi ${String(cooldown).replace('.', ',')} giây`,
    `phạm vi ${radius}`,
    `số lượng ${count}`,
  ]
  if (level >= FORM_RANKS[2]) parts.push(EFFECT_NAMES[level3Effect])
  if (level >= FORM_RANKS[3]) parts.push(`nổ thêm ${Math.round(BURST_SCALE * 100)}%`)
  return parts.join(' · ')
}

function requirementText(tree: TreeDef, { slots, level }: Requirement): string {
  const names = slots.map((slot) => identity(slot, tree.nodes[slot]).name)
  return `Cần ${names.join(' hoặc ')} cấp ${level}`
}

function binding(run: Run, slot: SlotId, id: string): Pick<ArtsSlotView, 'bound' | 'canBind'> {
  if (SLOT_KIND[slot] !== 'buff') return { bound: null, canBind: [false, false] }
  const buff = id as BuffId
  const side = run.bindings.indexOf(buff)
  return {
    bound: side < 0 ? null : (side as Side),
    canBind: [bindBuff(run, 0, buff) !== null, bindBuff(run, 1, buff) !== null],
  }
}
