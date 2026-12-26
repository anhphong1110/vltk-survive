import { skillById } from './skills'
import type { SlotId } from './trees/types'
import type { Level3Effect } from './types'

export type VariantId =
  | 'lienHoan'
  | 'hoiLoi'
  | 'loiAn'
  | 'noPhu'
  | 'phongAn'
  | 'buaBay'
  | 'dayRa'
  | 'hutVao'
  | 'hoThe'
  | 'muaSet'
  | 'truyKich'
  | 'loiTran'

export type Variants = Partial<Record<SlotId, VariantId>>

export interface VariantDef {
  id: VariantId
  skillId: string
  name: string
  benefit: string
  tradeoff: string
}

export const MARK_TRIGGERS: readonly string[] = ['tranPhu', 'loiTrong']

export const VARIANT_TUNING = {
  lienHoan: { hopScale: 1.35 },
  hoiLoi: { hitShare: 0.6, minHits: 3, repeatScale: 0.15 },
  loiAn: { duration: 4, blastRadius: 40, blastScale: 1 },
  noPhu: { scalePerExtraCharge: 0.5, radiusScale: 1.2 },
  phongAn: { radiusScale: 1.25, slowPower: 0.75, duration: 2.5 },
  buaBay: { radiusScale: 1.1, triggerRadius: 30, armTime: 0.4, duration: 8, maxTraps: 3 },
  dayRa: { distance: 80 },
  hutVao: { distance: 60, keep: 30, radiusScale: 1.2 },
  hoThe: { radiusScale: 0.75, guard: 0.2, duration: 1.2 },
  muaSet: { countScale: 1.5 },
  truyKich: { countShare: 0.6, boltsPerTarget: 2, delay: 0.45, stagger: 0.08 },
  loiTran: { radius: 110, duration: 3, interval: 0.5, targets: 16 },
} as const

export const VARIANT_DAMAGE: Record<VariantId, number> = {
  lienHoan: 0.9,
  hoiLoi: 1,
  loiAn: 0.8,
  noPhu: 1.35,
  phongAn: 0.9,
  buaBay: 1.5,
  dayRa: 0.85,
  hutVao: 0.85,
  hoThe: 0.75,
  muaSet: 0.7,
  truyKich: 0.9,
  loiTran: 0.3,
}

export const VARIANT_COOLDOWN: Partial<Record<VariantId, number>> = { noPhu: 1.15 }

export const VARIANT_EFFECT: Partial<Record<VariantId, Level3Effect>> = { dayRa: 'slow', hutVao: 'leech', phongAn: 'burn' }

export const level3EffectOf = (skillId: string, variant?: VariantId): Level3Effect =>
  (variant && VARIANT_EFFECT[variant]) || skillById(skillId).level3Effect

export const returningHits = (bounces: number) =>
  Math.max(VARIANT_TUNING.hoiLoi.minHits, Math.ceil(bounces * VARIANT_TUNING.hoiLoi.hitShare))

export const stackedScale = (charges: number) => 1 + VARIANT_TUNING.noPhu.scalePerExtraCharge * (charges - 1)

export const rainBolts = (count: number) => Math.ceil(count * VARIANT_TUNING.muaSet.countScale)

export const huntBolts = (count: number) => Math.ceil(count * VARIANT_TUNING.truyKich.countShare)

const percent = (share: number) => Math.round(Math.abs(share - 1) * 100)

const define = (skillId: string, id: VariantId, name: string, benefit: string, tradeoff: string): VariantDef => ({
  id,
  skillId,
  name,
  benefit,
  tradeoff,
})

export const VARIANTS: readonly VariantDef[] = [
  define('lienLoi', 'lienHoan', 'Cuồng Lôi Chấn Địa',
    `Tia sét nảy xa hơn ${percent(VARIANT_TUNING.lienHoan.hopScale)}%, không đánh lặp mục tiêu.`,
    `Sát thương giảm ${percent(VARIANT_DAMAGE.lienHoan)}%.`),
  define('lienLoi', 'hoiLoi', 'Hồi Lôi',
    'Hết mục tiêu mới thì sét quay lại quái còn sống. Hợp trùm đơn.',
    `Số lần đánh còn ${Math.round(VARIANT_TUNING.hoiLoi.hitShare * 100)}%, lần đánh lại chỉ gây ${Math.round(VARIANT_TUNING.hoiLoi.repeatScale * 100)}%.`),
  define('lienLoi', 'loiAn', 'Túy Tiên Tá Cốt',
    'Đóng ấn lên quái. Thiên Lôi Chấn Nhạc hoặc Cuồng Phong Sậu Điện đánh trúng làm ấn nổ một lần.',
    `Sát thương giảm ${percent(VARIANT_DAMAGE.loiAn)}%. Cần chiêu khác để kích ấn.`),
  define('loiTrong', 'dayRa', 'Hô Phong Pháp',
    'Cuồng phong hất quái xa gấp đôi. Từ cấp 7 còn làm chậm.',
    `Sát thương giảm ${percent(VARIANT_DAMAGE.dayRa)}%. Quái bị tản ra.`),
  define('loiTrong', 'hutVao', 'Cửu Thiên Cương Phong',
    `Sóng rộng hơn ${percent(VARIANT_TUNING.hutVao.radiusScale)}%, kéo quái lại gần. Từ cấp 7 hút máu.`,
    `Sát thương giảm ${percent(VARIANT_DAMAGE.hutVao)}%. Không còn đẩy lùi.`),
  define('loiTrong', 'hoThe', 'Thiên Thanh Địa Trọc',
    `Phá đạn quanh mình, giảm ${Math.round(VARIANT_TUNING.hoThe.guard * 100)}% sát thương nhận trong ${String(VARIANT_TUNING.hoThe.duration).replace('.', ',')} giây.`,
    `Sát thương giảm ${percent(VARIANT_DAMAGE.hoThe)}%, sóng hẹp hơn ${percent(VARIANT_TUNING.hoThe.radiusScale)}%.`),
  define('tranPhu', 'noPhu', 'Khí Tâm Phù',
    `Dồn mọi lá bùa nổ ngay điểm ngắm, mạnh hơn ${percent(VARIANT_DAMAGE.noPhu)}%, rộng hơn.`,
    `Chỉ một vụ nổ, hồi chiêu lâu hơn ${percent(VARIANT_COOLDOWN.noPhu!)}%.`),
  define('tranPhu', 'phongAn', 'Ki Bán Phù',
    `Giữ vùng làm chậm mạnh ${String(VARIANT_TUNING.phongAn.duration).replace('.', ',')} giây. Từ cấp 7 đốt cháy.`,
    `Sát thương giảm ${percent(VARIANT_DAMAGE.phongAn)}%. Chỉ một vùng, không đẩy lùi.`),
  define('tranPhu', 'buaBay', 'Thúc Phược Chú',
    `Đặt bùa chờ quái giẫm vào, nổ mạnh hơn ${percent(VARIANT_DAMAGE.buaBay)}%.`,
    `Tối đa ${VARIANT_TUNING.buaBay.maxTraps} lá, tự tắt sau ${VARIANT_TUNING.buaBay.duration} giây. Lá cùng lượt không cộng dồn.`),
  define('thienKiep', 'muaSet', 'Ngũ Lôi Chánh Pháp',
    `Sét rơi rải khắp màn, nhiều hơn ${percent(VARIANT_TUNING.muaSet.countScale)}% số tia.`,
    `Mỗi tia yếu hơn ${percent(VARIANT_DAMAGE.muaSet)}%.`),
  define('thienKiep', 'truyKich', 'Truy Kích',
    `Sét bám theo quái trâu nhất, không đánh hụt. Hợp trùm và quái đang chạy.`,
    `Ít tia, đánh trễ, mỗi tia yếu hơn ${percent(VARIANT_DAMAGE.truyKich)}%. Mỗi quái tối đa ${VARIANT_TUNING.truyKich.boltsPerTarget} tia.`),
  define('thienKiep', 'loiTran', 'Lôi Trận',
    `Dựng trận sét giữ chỗ đông quái ${VARIANT_TUNING.loiTran.duration} giây, đánh nhiều nhịp.`,
    `Chỉ đánh trong trận, mỗi nhịp tối đa ${VARIANT_TUNING.loiTran.targets} quái.`),
]

export const variantsOf = (skillId: string) => VARIANTS.filter((variant) => variant.skillId === skillId)

export const variantById = (id: VariantId) => VARIANTS.find((variant) => variant.id === id)!
