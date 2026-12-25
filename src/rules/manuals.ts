import { MANUAL_CHOICES, MANUALS, type ManualId } from '../data/manuals'
import { MARK_TRIGGERS } from '../data/variants'
import type { OwnedSkill } from './build'
import type { Rng } from './rng'

const owns = (skills: readonly OwnedSkill[], skillId: string) => skills.some((skill) => skill.skillId === skillId)

const ELIGIBILITY: Record<ManualId, (skills: readonly OwnedSkill[]) => boolean> = {
  nguLoi: () => true,
  vanQuan: () => true,
  phongLoiBo: () => true,
  diHoa: (skills) => skills.some((skill) => skill.variant === 'loiAn') && MARK_TRIGGERS.some((id) => owns(skills, id)),
  amDuong: (skills) => owns(skills, 'loiTrong'),
  thienNhan: (skills) => skills.length >= 2,
}

export const isEligible = (id: ManualId, skills: readonly OwnedSkill[]) => ELIGIBILITY[id](skills)

export function offerManuals(skills: readonly OwnedSkill[], taken: readonly ManualId[], rng: Rng): ManualId[] {
  const pool = MANUALS.map((manual) => manual.id).filter((id) => !taken.includes(id) && isEligible(id, skills))
  const offer: ManualId[] = []
  while (offer.length < MANUAL_CHOICES && pool.length > 0) offer.push(...pool.splice(rng.int(pool.length), 1))
  return offer
}
