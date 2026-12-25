import { characterById } from '../data/characters'
import { GEAR_SETS } from '../data/gearSets'
import type { CharacterId } from '../data/types'
import type { Progress } from '../rules/milestones'

export interface CollectionRow {
  id: string
  name: string
  found: string[]
  missing: string[]
  count: number
  firstCharacter?: CharacterId
}

export function collectionRows({ foundGear, firstFullSet }: Progress): CollectionRow[] {
  return GEAR_SETS.map(({ id, name, pieceIds }) => {
    const found = pieceIds.filter((piece) => foundGear.includes(piece))
    const missing = pieceIds.filter((piece) => !foundGear.includes(piece))
    return { id, name, found, missing, count: found.length, firstCharacter: firstFullSet[id] }
  })
}

export function collectedText({ count, found, missing }: CollectionRow): string {
  const total = found.length + missing.length
  return missing.length === 0 ? `Đã sưu tầm đủ ${count}/${total} món` : `Sưu tầm ${count}/${total} món`
}

export function activatedText({ firstCharacter }: CollectionRow): string {
  return firstCharacter
    ? `Đã kích hoạt trọn bộ · đầu tiên: ${characterById(firstCharacter).name}`
    : 'Chưa kích hoạt trọn bộ'
}
