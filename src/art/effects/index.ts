import type { Behavior } from '../../data/types'
import { drawCastMark, MARK_LIFE } from './blast'
import { drawBoomerang } from './boomerang'
import { CHAIN_LIFE, drawChain } from './chain'
import type { EffectArt } from './frame'
import { drawGuard } from './guard'
import { drawNova, NOVA_LIFE } from './nova'
import { drawOrbitBlades } from './orbit'
import { drawProjectile } from './projectile'
import { drawPull } from './pull'
import { drawStrikes, STRIKE_ART_LIFE } from './strike'
import { drawSummoned } from './summon'
import { drawZone } from './zone'

export { drawBlock } from './guard'
export { drawPounce } from './summon'

export const EFFECTS: Record<Behavior, EffectArt> = {
  nova: drawNova,
  projectile: drawProjectile,
  boomerang: drawBoomerang,
  chain: drawChain,
  zone: drawZone,
  strike: drawStrikes,
  orbit: drawOrbitBlades,
  summon: drawSummoned,
  guard: drawGuard,
  pull: drawPull,
}

const MARK = { draw: drawCastMark, life: MARK_LIFE }

export const CAST_ART: Record<Behavior, { draw: EffectArt; life: number }> = {
  nova: { draw: drawNova, life: NOVA_LIFE },
  chain: { draw: drawChain, life: CHAIN_LIFE },
  strike: { draw: drawStrikes, life: STRIKE_ART_LIFE },
  projectile: MARK,
  boomerang: MARK,
  zone: MARK,
  orbit: MARK,
  summon: MARK,
  guard: MARK,
  pull: MARK,
}
