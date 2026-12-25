import type { CharacterId } from '../../data/types'
import type { ActorKind } from '../../sim/enemies'
import { CUNG_THU } from './foes/cungThu'
import { SOI } from './foes/soi'
import { THO_PHI } from './foes/thoPhi'
import { TRAI_CHU } from './foes/traiChu'
import { TRUONG_CO } from './heroes/truongCo'
import type { Figure, FoeFigure } from './types'

export const FOE_FIGURES: Partial<Record<ActorKind, FoeFigure>> = {
  thoPhi: THO_PHI,
  soi: SOI,
  cungThu: CUNG_THU,
  traiChu: TRAI_CHU,
}

export const HERO_FIGURES: Partial<Record<CharacterId, Figure>> = {
  truongCo: TRUONG_CO,
}
