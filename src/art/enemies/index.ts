import type { EnemyKind } from '../../data/enemies'
import { CHUM_TINH } from './chumTinh'
import type { EnemyArt } from './types'

export type { EnemyArt }

export const ENEMY_ART: Partial<Record<EnemyKind, EnemyArt>> = {
  chumTinh: CHUM_TINH,
}
