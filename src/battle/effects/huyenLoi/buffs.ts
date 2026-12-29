import { BOOKS } from '../../../art/effects/flipbook.ts'
import { sized } from '../clips.ts'
import { novaRing, onHip, type SkillLook } from '../skillClips.ts'
import { firstThisTick } from '../skillMemory.ts'
import { skillLifeSeconds, skillRadiusSu } from '../skillVfxCatalog.ts'

const AURA_PULSE_ALPHA = 0.54

const hoTheLoiCuong: SkillLook = {
  damaged: (_event, { world, memory }) => {
    const radius = skillRadiusSu('hoTheLoiCuong', null)
    if (radius === undefined || !firstThisTick(memory, 'hoTheLoiCuong', world.tick)) return []
    const scale = memory.buffScales.get('hoTheLoiCuong') ?? 1
    return [novaRing(world.hero, radius * scale, { alpha: AURA_PULSE_ALPHA })]
  },
}

const danLoiQuyNguyen: SkillLook = {
  landed: (_area, record) =>
    record.beat === 0
      ? [{ ...sized(BOOKS.cast, 118), at: onHip, life: skillLifeSeconds('danLoiQuyNguyen'), follow: true }]
      : [],
}

const banThachLoiGiap: SkillLook = {
  landed: (area, record, { world, memory }) => {
    if (record.beat === 0 || !firstThisTick(memory, 'banThachLoiGiap', world.tick)) return []
    return [novaRing(area, area.radius, { lifeMs: 220 })]
  },
}

export const BUFF_LOOKS = { hoTheLoiCuong, danLoiQuyNguyen, banThachLoiGiap } satisfies Record<string, SkillLook>
