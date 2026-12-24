import type { EnemyKind } from '../../data/enemies'
import type { Enemy } from '../enemies'
import type { World } from '../world'
import { crackBell } from './chuongNut'
import { denLongMa } from './denLongMa'
import { moGo } from './moGo'
import { chase } from './movement'
import { suTuDa } from './suTuDa'

export type Brain = (world: World, enemy: Enemy) => void

export const BRAINS: Record<EnemyKind, Brain> = {
  chumTinh: chase,
  roiGiay: chase,
  denLongMa,
  suTuDa,
  chuongNut: chase,
  moGo: chase,
}

export const AURAS: Partial<Record<EnemyKind, Brain>> = { moGo }

export const DEATH_RATTLES: Partial<Record<EnemyKind, Brain>> = { chuongNut: crackBell }
