import type { CharacterId } from '../../data/types'
import type { PixelSprite } from '../pixels'
import { A_LINH } from './aLinh'
import { BACH_SUONG } from './bachSuong'
import { DOAN_LIET } from './doanLiet'
import { HAI_TRIEU } from './haiTrieu'
import { HONG_LAC } from './hongLac'
import { LUC_TRAN_NHAC } from './lucTranNhac'
import { MAC_THANH_DANG } from './macThanhDang'
import { SA_MAN } from './saMan'
import { TO_YEN } from './toYen'
import { TRUONG_CO } from './truongCo'

export const CHARACTER_ART: Record<CharacterId, PixelSprite> = {
  lucTranNhac: LUC_TRAN_NHAC,
  toYen: TO_YEN,
  macThanhDang: MAC_THANH_DANG,
  aLinh: A_LINH,
  bachSuong: BACH_SUONG,
  haiTrieu: HAI_TRIEU,
  hongLac: HONG_LAC,
  doanLiet: DOAN_LIET,
  truongCo: TRUONG_CO,
  saMan: SA_MAN,
}
