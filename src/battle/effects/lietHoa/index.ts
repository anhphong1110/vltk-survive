import type { SkillId } from '../../../contracts/skills.ts'
import { ALL_SKILL_SPECS } from '../../../data/skills/catalog.ts'
import type { SkillLook } from '../skillClips.ts'
import type { FrameLook } from '../skillLooks.ts'
import { BUFF_LOOKS, burstGuardedHeart } from './buffs.ts'
import { FIELD_SKILL_LOOKS } from './fields.ts'
import { cuuDuong } from './lotus.ts'
import { drawSeals, emberFlare, STRIKE_LOOKS } from './strikes.ts'

export { LIET_HOA_FIELDS } from './fields.ts'
export { LIET_HOA_BLADES, LIET_HOA_SHOTS } from './shots.ts'

const flare = (windupSeconds: number) => ({ ...emberFlare(36, windupSeconds * 1000), extra: true })

const hits: Partial<Record<SkillId, SkillLook>> = { ...STRIKE_LOOKS, cuuDuongLienHoa: cuuDuong }

const actives: Partial<Record<SkillId, SkillLook>> = Object.fromEntries(
  ALL_SKILL_SPECS.filter(({ sect, kind }) => sect === 'lietHoa' && kind !== 'buff')
    .map(({ id }) => [id, { flare, ...hits[id], ...FIELD_SKILL_LOOKS[id] }]),
)

export const LIET_HOA_LOOKS: Partial<Record<SkillId, SkillLook>> = { ...actives, ...BUFF_LOOKS }

export const LIET_HOA_FRAMES: Partial<Record<SkillId, FrameLook>> = {
  chuTuocAn: drawSeals,
  duongViemHoTam: burstGuardedHeart,
}
