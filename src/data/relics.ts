import type { RelicId } from './types'
import type { BossId } from './waves'

export interface RelicDef {
  id: RelicId
  name: string
  description: string
  boss: BossId
}

export const DEN_HONG_CHAM = { chance: 0.2, needles: 8, speed: 240, radius: 5, duration: 0.4, share: 0.5 }

export const SONG_DAO = { chance: 0.15 }

const percent = (share: number) => `${Math.round(share * 100)}%`

export const RELICS: readonly RelicDef[] = [
  { id: 'hoPhuHacLam', name: 'Hổ Phù Hắc Lâm', description: 'Cứ 12 giây gọi hai lâu la đánh giúp', boss: 'traiChu' },
  {
    id: 'denHongCham',
    name: 'Đèn Hồng Châm',
    description: `Đòn chiêu hạ quái có ${percent(DEN_HONG_CHAM.chance)} cơ hội bắn ra một vòng kim`,
    boss: 'hoaDangNuong',
  },
  {
    id: 'songDaoKhuyet',
    name: 'Song Đao Khuyết',
    description: `Mỗi lần ra chiêu đánh có ${percent(SONG_DAO.chance)} cơ hội ra thêm lần nữa`,
    boss: 'songSu',
  },
  { id: 'matNaVoDien', name: 'Mặt Nạ Vô Diện', description: 'Kỷ vật trong hành trình này', boss: 'voDienTongSu' },
]

export const HO_PHU = { period: 12, first: 1, count: 2, duration: 10, speed: 150, damage: 12, interval: 0.6, reach: 24 }

export function relicById(id: RelicId): RelicDef {
  return RELICS.find((relic) => relic.id === id)!
}

export function relicOf(boss: BossId): RelicDef {
  return RELICS.find((relic) => relic.boss === boss)!
}
