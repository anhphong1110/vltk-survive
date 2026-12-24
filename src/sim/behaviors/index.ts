import type { Behavior } from '../../data/types'
import { castBoomerang } from './boomerang'
import { castChain } from './chain'
import { castGuard } from './guard'
import { castNova } from './nova'
import { castOrbit } from './orbit'
import { castProjectile } from './projectile'
import { castPull } from './pull'
import type { CastFn } from './shared'
import { castStrike } from './strike'
import { castSummon } from './summon'
import { castZone } from './zone'

export type { CastFn }

export const BEHAVIORS: Record<Behavior, CastFn> = {
  nova: castNova,
  projectile: castProjectile,
  boomerang: castBoomerang,
  chain: castChain,
  zone: castZone,
  strike: castStrike,
  orbit: castOrbit,
  summon: castSummon,
  guard: castGuard,
  pull: castPull,
}
