import type { EnemyKind } from '../../data/enemies'
import type { ActorKind, Enemy } from '../enemies'
import type { World } from '../world'
import { crackBell } from './chuongNut'
import { cungThu } from './cungThu'
import { moGo } from './moGo'
import { chase } from './movement'
import { suTuDa } from './suTuDa'

export type Brain = (world: World, enemy: Enemy) => void

export const BRAINS: Record<EnemyKind, Brain> = {
  thoPhi: chase,
  soi: chase,
  cungThu,
  suTuDa,
  chuongNut: chase,
  moGo: chase,
}

export const AURAS: Partial<Record<ActorKind, Brain>> = { moGo }

export const DEATH_RATTLES: Partial<Record<ActorKind, Brain>> = { chuongNut: crackBell }
