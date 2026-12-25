import type { ActorKind } from '../../sim/enemies'
import { THO_PHI } from './thoPhi'
import { TRAI_CHU } from './traiChu'
import { CHUONG_NUT } from './chuongNut'
import { CUNG_THU } from './cungThu'
import { HOA_DANG_NUONG } from './hoaDangNuong'
import { MO_GO } from './moGo'
import { SOI } from './soi'
import { SONG_SU } from './songSu'
import { SU_TU_DA } from './suTuDa'
import type { EnemyArt } from './types'
import { VO_DIEN_TONG_SU } from './voDienTongSu'

export type { EnemyArt }

export const ENEMY_ART: Record<ActorKind, EnemyArt> = {
  thoPhi: THO_PHI,
  soi: SOI,
  cungThu: CUNG_THU,
  suTuDa: SU_TU_DA,
  chuongNut: CHUONG_NUT,
  moGo: MO_GO,
  traiChu: TRAI_CHU,
  hoaDangNuong: HOA_DANG_NUONG,
  songSu: SONG_SU,
  voDienTongSu: VO_DIEN_TONG_SU,
}
