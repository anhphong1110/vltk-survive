import type { Stats } from './types'

export type GearEffectId = 'dienManh' | 'sietNay' | 'loiKich' | 'giangThe' | 'phanChan' | 'khienDa' | 'tranThe'

export interface SetTier {
  pieces: 2 | 3 | 4 | 5
  text: string
  effect?: GearEffectId
  stats?: Partial<Stats>
}

export interface GearSet {
  id: 'thienLoi' | 'huyenVu'
  name: string
  pieceIds: readonly string[]
  tiers: readonly SetTier[]
}

export const GEAR_EFFECT_TUNING = {
  dienManh: { bonus: 0.1 },
  sietNay: { bounces: 1 },
  loiKich: { share: 0.4, cooldown: 1.5, reach: 120 },
  giangThe: { every: 8, targets: 4, damage: 40, reach: 260 },
  phanChan: { share: 1.5 },
  khienDa: { every: 8, share: 0.15 },
  tranThe: { cooldown: 3, radius: 90, damage: 30, slow: 0.5 },
} as const

const { dienManh, sietNay, loiKich, giangThe, phanChan, khienDa, tranThe } = GEAR_EFFECT_TUNING

const percent = (share: number) => `${Math.round(share * 100)}%`

export const GEAR_SETS: readonly GearSet[] = [
  {
    id: 'thienLoi',
    name: 'Thiên Lôi',
    pieceIds: ['chuongGioDong', 'aoBongDay', 'khanMatMeo', 'xaCapVai', 'dongXuChiDo'],
    tiers: [
      { pieces: 2, effect: 'dienManh', text: `Chiêu Huyền Lôi và sét bộ +${percent(dienManh.bonus)}` },
      { pieces: 3, effect: 'sietNay', text: `Chiêu nảy (như Thiên Tế Tấn Lôi) thêm ${sietNay.bounces} lần` },
      { pieces: 4, effect: 'loiKich', text: `Chí mạng gọi sét ${percent(loiKich.share)}, ${loiKich.cooldown} giây/lần` },
      { pieces: 5, effect: 'giangThe', text: `Thiên Lôi Giáng Thế: ${giangThe.every} giây sét ${giangThe.targets} địch` },
    ],
  },
  {
    id: 'huyenVu',
    name: 'Huyền Vũ',
    pieceIds: ['canGoTao', 'giapDaTrau', 'nonLaRong', 'giayCo', 'ngocHuyetDu'],
    tiers: [
      { pieces: 2, stats: { armor: 3 }, text: 'Giáp +3' },
      { pieces: 3, effect: 'phanChan', text: `Phản Chấn: trả ${percent(phanChan.share)} đòn cho kẻ đánh` },
      { pieces: 4, effect: 'khienDa', text: `Cứ ${khienDa.every} giây được khiên ${percent(khienDa.share)} máu` },
      { pieces: 5, effect: 'tranThe', text: `Huyền Vũ Trấn Thế: bị đánh thì nổ chấn, ${tranThe.cooldown} giây/lần` },
    ],
  },
]
