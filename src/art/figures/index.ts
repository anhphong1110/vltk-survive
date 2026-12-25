import type { CharacterId } from '../../data/types'
import { TRUONG_CO } from './heroes/truongCo'
import type { Figure } from './types'

export const HERO_FIGURES: Partial<Record<CharacterId, Figure>> = {
  truongCo: TRUONG_CO,
}
