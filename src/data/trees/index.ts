import type { SectId } from '../types'
import { HUYEN_LOI_TREE } from './huyenLoi'
import type { TreeDef } from './types'

const TREES: Partial<Record<SectId, TreeDef>> = { huyenLoi: HUYEN_LOI_TREE }

export function treeOf(sect: SectId): TreeDef {
  const tree = TREES[sect]
  if (!tree) throw new Error(`No skill tree: ${sect}`)
  return tree
}
