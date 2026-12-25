import type { RelicId } from './types'
import type { BossId } from './waves'

export interface RelicDef {
  id: RelicId
  name: string
  description: string
  boss: BossId
}

export const RELICS: readonly RelicDef[] = [
  { id: 'hoPhuHacLam', name: 'Hổ Phù Hắc Lâm', description: 'Cứ 12 giây gọi hai lâu la đánh giúp', boss: 'traiChu' },
  { id: 'denHongCham', name: 'Đèn Hồng Châm', description: 'Quái chết có cơ hội bắn ra một vòng kim', boss: 'hoaDangNuong' },
  { id: 'songDaoKhuyet', name: 'Song Đao Khuyết', description: 'Mỗi lần ra chiêu có 15% cơ hội ra thêm lần nữa', boss: 'songSu' },
  { id: 'matNaVoDien', name: 'Mặt Nạ Vô Diện', description: 'Buff kéo dài thêm 50%', boss: 'voDienTongSu' },
]

export const RELIC_GOLD = 100

export const HO_PHU = { period: 12, first: 1, count: 2, duration: 10, speed: 150, damage: 12, interval: 0.6, reach: 24 }

export function relicById(id: RelicId): RelicDef {
  return RELICS.find((relic) => relic.id === id)!
}

export function relicOf(boss: BossId): RelicDef {
  return RELICS.find((relic) => relic.boss === boss)!
}
