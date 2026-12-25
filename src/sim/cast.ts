import type { OwnedSkill } from '../rules/build'
import type { Rect } from './arena'

export interface Cast {
  pushed: Set<number>
  burst: Set<number>
  bounds: Rect | null
  seal?: Cast
  struck?: Set<number>
}

// The mark travels with the skill into shots, areas and fields that hit later.
export const repeatOf = (skill: OwnedSkill): OwnedSkill => ({ ...skill, repeated: true }) as OwnedSkill

export const isRepeat = (skill: OwnedSkill) => 'repeated' in skill

export function newCast(bounds: Rect | null = null): Cast {
  return { pushed: new Set(), burst: new Set(), bounds }
}
