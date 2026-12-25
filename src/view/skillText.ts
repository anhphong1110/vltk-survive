import { skillById } from '../data/skills'
import type { Level3Effect, SkillLevel } from '../data/types'
import {
  VARIANT_COOLDOWN,
  VARIANT_DAMAGE,
  VARIANT_TUNING,
  huntBolts,
  level3EffectOf,
  rainBolts,
  returningHits,
  stackedScale,
  type VariantId,
} from '../data/variants'
import { FORM_RANKS, type SkillRank } from '../rules/form'
import { BURST_SCALE } from '../sim/blasts'
import { formatNumber } from './statText'

const EFFECT_NAMES: Record<Level3Effect, string> = {
  burn: 'đốt cháy',
  poison: 'gây độc',
  slow: 'làm chậm',
  knockback: 'đẩy lùi',
  leech: 'hút máu',
  pierce: 'xuyên',
}

const { buaBay, dayRa, loiTran, truyKich } = VARIANT_TUNING

const VARIANT_REACH: Record<VariantId, (radius: number) => number> = {
  lienHoan: (radius) => radius * VARIANT_TUNING.lienHoan.hopScale,
  hoiLoi: (radius) => radius,
  loiAn: (radius) => radius,
  noPhu: (radius) => radius * VARIANT_TUNING.noPhu.radiusScale,
  phongAn: (radius) => radius * VARIANT_TUNING.phongAn.radiusScale,
  buaBay: (radius) => radius * buaBay.radiusScale,
  dayRa: (radius) => radius,
  hutVao: (radius) => radius * VARIANT_TUNING.hutVao.radiusScale,
  hoThe: (radius) => radius * VARIANT_TUNING.hoThe.radiusScale,
  muaSet: (radius) => radius,
  truyKich: (radius) => radius,
  loiTran: () => loiTran.radius,
}

const VARIANT_VOLLEY: Record<VariantId, (count: number) => string[]> = {
  lienHoan: (count) => [`số lượng ${count}`],
  hoiLoi: (count) => [`số lượng ${returningHits(count)}`],
  loiAn: (count) => [`số lượng ${count}`],
  noPhu: () => ['1 vụ nổ'],
  phongAn: () => ['1 vùng'],
  buaBay: (count) => [`${count} lá mỗi lần (tối đa ${buaBay.maxTraps})`],
  dayRa: () => [`hất lùi ${dayRa.distance}`],
  hutVao: () => [],
  hoThe: () => [],
  muaSet: (count) => [`số lượng ${rainBolts(count)}`],
  truyKich: (count) => [`số lượng ${huntBolts(count)} (tối đa ${truyKich.boltsPerTarget} mỗi quái)`],
  loiTran: () => [`${loiTran.duration / loiTran.interval} nhịp, mỗi nhịp tối đa ${loiTran.targets} quái`],
}

export function skillText(id: string, level: SkillRank, variant?: VariantId): string {
  const base = skillById(id).levels[level - 1]
  const parts = variant ? variantStats(base, variant) : plainStats(base)
  if (level >= FORM_RANKS[2]) parts.push(EFFECT_NAMES[level3EffectOf(id, variant)])
  if (level >= FORM_RANKS[3]) parts.push(burstText(variant))
  return parts.join(' · ')
}

function plainStats({ damage, cooldown, radius, count }: SkillLevel): string[] {
  return [...coreStats(damage, cooldown, radius), `số lượng ${count}`]
}

function variantStats({ damage, cooldown, radius, count }: SkillLevel, variant: VariantId): string[] {
  const dealt = damage * VARIANT_DAMAGE[variant] * (variant === 'noPhu' ? stackedScale(count) : 1)
  const wait = cooldown * (VARIANT_COOLDOWN[variant] ?? 1)
  return [...coreStats(dealt, wait, VARIANT_REACH[variant](radius)), ...VARIANT_VOLLEY[variant](count)]
}

function coreStats(damage: number, cooldown: number, radius: number): string[] {
  return [
    `Sát thương ${formatNumber(damage)}`,
    `hồi ${String(Math.round(cooldown * 100) / 100).replace('.', ',')} giây`,
    `phạm vi ${Math.round(radius)}`,
  ]
}

function burstText(variant?: VariantId): string {
  const extra = `nổ thêm ${Math.round(BURST_SCALE * 100)}%`
  return variant === 'loiTran' ? `mỗi quái ${extra} một lần` : extra
}
