import { VFX_SHEETS, type SheetName } from '../../../art/effects/vfxSheets.ts'
import type { BuffSkillId, SkillId } from '../../../contracts/skills.ts'
import { DEPTH_SCALE } from '../../../shell/groundProjection.ts'
import { asEffects } from '../effectTypes.ts'
import type { Aura } from '../heroAuras.ts'
import { sheetClip } from '../sheetClips.ts'
import type { SkillLook } from '../skillClips.ts'
import type { FrameLook } from '../skillLooks.ts'
import { recordOf } from '../skillMemory.ts'
import { skillRadiusSu, skillWardKnockback } from '../skillVfxCatalog.ts'
import { emberFlare, fireBlast, HERO_CHEST } from './strikes.ts'

const RING_ALPHA = 0.75
const WISPS = 3
const WISP_RADIUS = 18
const WISP_TURN_MS = 2400
const WISP_FRAME_GAP = 4

const flameRing: Aura = (feet, fade, { nowMs, calm, buffScales }) => {
  const radius = skillRadiusSu('phanThanQuyet', null)! * (buffScales?.get('phanThanQuyet') ?? 1)
  const alpha = RING_ALPHA * fade
  const ring = sheetClip({ sheet: 'fire/ring', at: feet, radius, alpha, lifeMs: Infinity, ground: true })
  if (calm) return [{ clip: { ...ring, still: true } }]
  const wisps = Array.from({ length: WISPS }, (_, wisp) => {
    const angle = 2 * Math.PI * (nowMs / WISP_TURN_MS + wisp / WISPS)
    const at = { x: feet.x + radius * Math.cos(angle), y: feet.y + radius * Math.sin(angle) * DEPTH_SCALE }
    return {
      clip: sheetClip({ sheet: 'fire/burning', at, radius: WISP_RADIUS, alpha: fade, lifeMs: Infinity }),
      ageOffset: (wisp * WISP_FRAME_GAP) / VFX_SHEETS['fire/burning'].fps,
    }
  })
  return [{ clip: ring }, ...wisps]
}

const chestArt = (sheet: SheetName, radius: number, alpha: number): Aura => (feet, fade, { calm }) => {
  const at = { x: feet.x + HERO_CHEST.x, y: feet.y + HERO_CHEST.y }
  return [{ clip: { ...sheetClip({ sheet, at, radius, alpha: alpha * fade, lifeMs: Infinity }), still: calm } }]
}

export const LIET_HOA_AURAS: Partial<Record<BuffSkillId, Aura>> = {
  phanThanQuyet: flameRing,
  nhienHuyetCong: chestArt('fire/nhienHuyetCong', 31, 0.82),
  duongViemHoTam: chestArt('fire/duongViemHoTam', 52, 0.8),
}

export const BUFF_LOOKS: Partial<Record<SkillId, SkillLook>> = {
  nhienHuyetCong: { landed: () => [emberFlare(44, 320)] },
}

export const burstGuardedHeart: FrameLook = (_layers, { world, build, memory, calm, play }) => {
  const slot = build.buffSkills.findIndex(({ skillId }) => skillId === 'duongViemHoTam')
  const knockback = skillWardKnockback('duongViemHoTam')
  const { hero } = world
  if (slot < 0 || !knockback || (hero.buffRemainingSeconds[slot] ?? 0) <= 0) return
  const record = recordOf(memory, build, 'duongViemHoTam')
  if (record.beat > 0 || hero.hp >= hero.maxHp * knockback.hpRatio) return
  record.beat = 1
  const blast = fireBlast(hero, knockback.radius * (memory.buffScales.get('duongViemHoTam') ?? 1))
  play(asEffects([calm ? { ...blast, life: 0.25 } : blast]))
}
