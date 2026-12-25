import type { BuffId } from '../data/buffs'
import type { SlotId } from '../data/trees/types'
import type { Side } from '../rules/buffs'
import { buffsOf, learnSlot, type Learned } from '../rules/tree'
import { loadoutOf } from './loadout'
import type { Bindings, LearnSnapshot, Run } from './run'

export function learn(run: Run, slot: SlotId): Run | null {
  if (!canStudy(run)) return null
  const { tree } = loadoutOf(run)
  const result = learnSlot(tree, slot, run.learned, run.exp)
  if (!result) return null
  const snapshot: LearnSnapshot = { learned: run.learned, exp: run.exp, bindings: run.bindings }
  const gained = buffsOf(tree, result.learned).find((buff) => !isLearned(run, run.learned, buff.id))
  const bindings = gained ? bindToEmptySide(run.bindings, gained.id) : run.bindings
  return { ...run, ...result, bindings, undo: [...run.undo, snapshot] }
}

export function undoLearn(run: Run): Run | null {
  const snapshot = run.undo.at(-1)
  if (!canStudy(run) || !snapshot) return null
  const boundStillLearned = run.bindings.every((id) => !id || isLearned(run, snapshot.learned, id))
  const bindings = boundStillLearned ? run.bindings : snapshot.bindings
  return { ...run, learned: snapshot.learned, exp: snapshot.exp, bindings, undo: run.undo.slice(0, -1) }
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
