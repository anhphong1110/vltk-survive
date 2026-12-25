import type { BuffId } from '../data/buffs'
import type { SlotId } from '../data/trees/types'
import { variantsOf, type VariantId, type Variants } from '../data/variants'
import type { Side } from '../rules/buffs'
import { VARIANT_RANK } from '../rules/form'
import { buffsOf, learnSlot, type Learned } from '../rules/tree'
import { loadoutOf } from './loadout'
import type { Bindings, LearnSnapshot, Run } from './run'

export function learn(run: Run, slot: SlotId, variant?: VariantId): Run | null {
  if (!canStudy(run)) return null
  const { tree } = loadoutOf(run)
  const result = learnSlot(tree, slot, run.learned, run.exp)
  if (!result || !acceptsVariant(tree.nodes[slot], result.learned[slot], variant)) return null
  const snapshot: LearnSnapshot = { learned: run.learned, variants: run.variants, exp: run.exp, bindings: run.bindings }
  const gained = buffsOf(tree, result.learned).find((buff) => !isLearned(run, run.learned, buff.id))
  const bindings = gained ? bindToEmptySide(run.bindings, gained.id) : run.bindings
  const variants = variant ? { ...run.variants, [slot]: variant } : run.variants
  return { ...run, ...result, variants, bindings, undo: [...run.undo, snapshot] }
}

export function switchVariant(run: Run, slot: SlotId, variant: VariantId): Run | null {
  const current = run.variants[slot]
  if (!run.training || !current || current === variant || !hasVariant(loadoutOf(run).tree.nodes[slot], variant)) return null
  const rewrite = (variants: Variants) => (variants[slot] ? { ...variants, [slot]: variant } : variants)
  const undo = run.undo.map((snapshot) => ({ ...snapshot, variants: rewrite(snapshot.variants) }))
  return { ...run, variants: rewrite(run.variants), undo }
}

export function undoLearn(run: Run): Run | null {
  const snapshot = run.undo.at(-1)
  if (!canStudy(run) || !snapshot) return null
  const boundStillLearned = run.bindings.every((id) => !id || isLearned(run, snapshot.learned, id))
  const bindings = boundStillLearned ? run.bindings : snapshot.bindings
  const { learned, variants, exp } = snapshot
  return { ...run, learned, variants, exp, bindings, undo: run.undo.slice(0, -1) }
}

function acceptsVariant(skillId: string, level: number, variant?: VariantId): boolean {
  const offered = level === VARIANT_RANK && variantsOf(skillId).length > 0
  return offered ? !!variant && hasVariant(skillId, variant) : variant === undefined
}

function hasVariant(skillId: string, variant: VariantId): boolean {
  return variantsOf(skillId).some((each) => each.id === variant)
}

export function bindBuff(run: Run, side: Side, id: BuffId): Run | null {
  if (!canStudy(run) || run.bindings[side] === id || !isLearned(run, run.learned, id)) return null
  const bindings: Bindings = [...run.bindings]
  const other = side === 0 ? 1 : 0
  if (bindings[other] === id) bindings[other] = bindings[side]
  bindings[side] = id
  return { ...run, bindings }
}

function canStudy({ phase, training }: Run): boolean {
  return training || phase === 'rest'
}

function isLearned(run: Run, learned: Learned, id: BuffId): boolean {
  return buffsOf(loadoutOf(run).tree, learned).some((buff) => buff.id === id)
}

function bindToEmptySide([left, right]: Bindings, id: BuffId): Bindings {
  if (!left) return [id, right]
  return right ? [left, right] : [left, id]
}
