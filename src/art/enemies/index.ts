import type { ActorKind } from '../../sim/enemies'
import { CHUM_TINH } from './chumTinh'
import { CHUM_TO } from './chumTo'
import { CHUONG_NUT } from './chuongNut'
import { DEN_LONG_MA } from './denLongMa'
import { HOA_DANG_NUONG } from './hoaDangNuong'
import { MO_GO } from './moGo'
import { ROI_GIAY } from './roiGiay'
import { SONG_SU } from './songSu'
import { SU_TU_DA } from './suTuDa'
import type { EnemyArt } from './types'
import { VO_DIEN_TONG_SU } from './voDienTongSu'

export type { EnemyArt }

export const ENEMY_ART: Record<ActorKind, EnemyArt> = {
  chumTinh: CHUM_TINH,
  roiGiay: ROI_GIAY,
  denLongMa: DEN_LONG_MA,
  suTuDa: SU_TU_DA,
  chuongNut: CHUONG_NUT,
  moGo: MO_GO,
  chumTo: CHUM_TO,
  hoaDangNuong: HOA_DANG_NUONG,
  songSu: SONG_SU,
  voDienTongSu: VO_DIEN_TONG_SU,
}
