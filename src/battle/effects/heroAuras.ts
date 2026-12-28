import { BOOKS } from '../../art/effects/flipbook.ts'
import { HIP_ABOVE_FEET } from '../../art/figures/hero.ts'
import type { WorldSnapshot } from '../../contracts/snapshot.ts'
import type { HeroBuild } from '../../shell/battleRenderer.ts'
import { toStage } from '../../shell/groundProjection.ts'
import { interpolate } from '../draw/interpolate.ts'
import type { Bounds } from '../geometry/telegraphShape.ts'
import type { BattleLayers } from '../layers.ts'
import { paintBattleClip, sized } from './clips.ts'

const GUARD_WIDTH = 208
const GUARD_BELOW_HIP = 6
const GUARD_FPS = 26
const GUARD_GLOW = 0.8
const FADE_OUT_SECONDS = 0.35

export function drawHeroAuras(
  layers: BattleLayers,
  world: Readonly<WorldSnapshot>,
  buffSkills: HeroBuild['buffSkills'],
  frame: {
    nowMs: number
    alpha: number
    warnings: readonly Bounds[]
    lean: boolean
    reducedMotion: boolean
    reduceFlash: boolean
  },
): void {
  const slot = buffSkills.findIndex(({ skillId }) => skillId === 'hoTheLoiCuong')
  const { hero } = world
  const remaining = hero.buffRemainingSeconds[slot] ?? 0
  if (remaining <= 0) return
  const feet = toStage(
    interpolate(hero.previousX, hero.x, frame.alpha),
    interpolate(hero.previousZ, hero.z, frame.alpha),
  )
  const at = { x: feet.x, y: feet.y - HIP_ABOVE_FEET + GUARD_BELOW_HIP }
  const halves = [[BOOKS.guardBack, 'ground'], [BOOKS.guardFront, 'air']] as const
  for (const [book, layer] of halves) {
    const clip = {
      ...sized(book, GUARD_WIDTH),
      at,
      layer,
      life: Number.POSITIVE_INFINITY,
      fps: GUARD_FPS,
      alpha: Math.min(1, remaining / FADE_OUT_SECONDS),
      glow: frame.lean || frame.reducedMotion ? 0 : GUARD_GLOW,
    }
    paintBattleClip(layers, clip, frame.nowMs / 1000, frame.warnings, frame.reduceFlash)
  }
}
