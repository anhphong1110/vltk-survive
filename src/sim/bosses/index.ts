import { BOSS_STATS, type BossStats } from '../../data/bosses'
import type { BossId } from '../../data/waves'
import type { Brain } from '../enemyBrains'
import { chumTo } from './chumTo'
import { hoaDangNuong } from './hoaDangNuong'
import { songSu } from './songSu'
import { voDienTongSu } from './voDienTongSu'

export interface Boss extends BossStats {
  brain: Brain
}

export const BOSSES: Record<BossId, Boss> = {
  chumTo: { ...BOSS_STATS.chumTo, brain: chumTo },
  hoaDangNuong: { ...BOSS_STATS.hoaDangNuong, brain: hoaDangNuong },
  songSu: { ...BOSS_STATS.songSu, brain: songSu },
  voDienTongSu: { ...BOSS_STATS.voDienTongSu, brain: voDienTongSu },
}
