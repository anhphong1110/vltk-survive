import { paintHero } from '../../art/figures/hero.ts'
import type { PosedHero } from '../../art/figures/heroArt.ts'
import type { Point } from '../../art/point.ts'
import type { HeroSnapshot } from '../../contracts/snapshot.ts'
import { HERO_FALL_MS } from '../../shell/resultHold.ts'
import type { Painter } from '../layers.ts'

const FALLEN_ANGLE = (78 * Math.PI) / 180
const SINK_SU = 30
const FADED_ALPHA = 0.55

export function createHeroFall() {
  let fellAtMs: number | null = null
  return (hero: Readonly<HeroSnapshot>, nowMs: number, reducedMotion: boolean): number => {
    if (hero.hp > 0 || hero.maxHp <= 0) {
      fellAtMs = null
      return 0
    }
    fellAtMs ??= nowMs
    return reducedMotion ? 1 : Math.min((nowMs - fellAtMs) / HERO_FALL_MS, 1)
  }
}

export function paintFallingHero(
  painter: Painter,
  { art, pose }: PosedHero,
  feet: Point,
  fall: number,
  facingRadians: number,
): void {
  const eased = fall * fall
  const backwards = Math.cos(facingRadians) >= 0 ? -1 : 1
  paintHero(
    painter,
    art,
    { ...pose, motion: 'idle', step: null, seconds: 0 },
    { x: feet.x, y: feet.y + SINK_SU * eased },
    { angle: backwards * FALLEN_ANGLE * eased, alpha: 1 - (1 - FADED_ALPHA) * eased },
  )
}
