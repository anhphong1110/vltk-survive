import { BOOKS } from '../../art/effects/flipbook.ts'
import { HIP_ABOVE_FEET } from '../../art/figures/hero.ts'
import type { Point } from '../../art/point.ts'
import type { BuffSkillId } from '../../contracts/skills.ts'
import type { WorldSnapshot } from '../../contracts/snapshot.ts'
import type { HeroBuild } from '../../shell/battleRenderer.ts'
import { toStage } from '../../shell/groundProjection.ts'
import { interpolate } from '../draw/interpolate.ts'
import type { Bounds } from '../geometry/telegraphShape.ts'
import type { BattleLayers } from '../layers.ts'
import { paintBattleClip, sized, type Clip } from './clips.ts'
import { sheetClip } from './sheetClips.ts'

const GUARD_WIDTH = 132
const GUARD_BELOW_HIP = 6
const GUARD_GLOW = 0.8
const WORN_FPS = 15
const ORB_WIDTH = 45
const ORB_GLOW = 0.5
const ORB_SIDE = 34
const ORB_HEIGHT = 55
const ORB_BOB = 6
const ORB_BOB_MS = 800
const ORB_FRAME_GAP = 6
const ARMOR_RADIUS = 60
const ARMOR_HEIGHT = 42
const ARMOR_ALPHA = 0.8
const FADE_OUT_SECONDS = 0.35

interface AuraFrame {
  nowMs: number
  alpha: number
  warnings: readonly Bounds[]
  lean: boolean
  reducedMotion: boolean
  reduceFlash: boolean
}

interface Worn {
  clip: Clip
  ageOffset?: number
}

type Aura = (feet: Point, fade: number, frame: AuraFrame) => Worn[]

const glowOf = (strength: number, { lean, reducedMotion }: AuraFrame) => (lean || reducedMotion ? 0 : strength)

const guard: Aura = (feet, fade, frame) => {
  const at = { x: feet.x, y: feet.y - HIP_ABOVE_FEET + GUARD_BELOW_HIP }
  const halves = [[BOOKS.guardBack, 'ground'], [BOOKS.guardFront, 'air']] as const
  return halves.map(([book, layer]) => ({
    clip: {
      ...sized(book, GUARD_WIDTH),
      at,
      layer,
      life: Number.POSITIVE_INFINITY,
      fps: WORN_FPS,
      alpha: fade,
      glow: glowOf(GUARD_GLOW, frame),
    },
  }))
}

const orbs: Aura = (feet, fade, frame) => {
  const bob = frame.reducedMotion ? 0 : ORB_BOB * Math.sin((2 * Math.PI * frame.nowMs) / ORB_BOB_MS)
  return [-ORB_SIDE, ORB_SIDE].map((side, index) => ({
    clip: {
      ...sized(BOOKS.orb, ORB_WIDTH),
      at: { x: feet.x + side, y: feet.y - ORB_HEIGHT + bob },
      layer: 'air',
      life: Number.POSITIVE_INFINITY,
      fps: WORN_FPS,
      alpha: fade,
      glow: glowOf(ORB_GLOW, frame),
    },
    ageOffset: (index * ORB_FRAME_GAP) / WORN_FPS,
  }))
}

const armor: Aura = (feet, fade, { reducedMotion }) => {
  const cue = {
    sheet: 'thunder/banThachLoiGiap',
    at: { x: feet.x, y: feet.y - ARMOR_HEIGHT },
    radius: ARMOR_RADIUS,
    alpha: ARMOR_ALPHA * fade,
    lifeMs: Infinity,
  } as const
  return [{ clip: { ...sheetClip(cue), still: reducedMotion } }]
}

const AURAS: Partial<Record<BuffSkillId, Aura>> = {
  hoTheLoiCuong: guard,
  danLoiQuyNguyen: orbs,
  banThachLoiGiap: armor,
}

export function drawHeroAuras(
  layers: BattleLayers,
  world: Readonly<WorldSnapshot>,
  buffSkills: HeroBuild['buffSkills'],
  frame: AuraFrame,
): void {
  const { hero } = world
  const feet = toStage(
    interpolate(hero.previousX, hero.x, frame.alpha),
    interpolate(hero.previousZ, hero.z, frame.alpha),
  )
  buffSkills.forEach(({ skillId }, slot) => {
    const remaining = hero.buffRemainingSeconds[slot] ?? 0
    const aura = AURAS[skillId]
    if (!aura || remaining <= 0) return
    const fade = Math.min(1, remaining / FADE_OUT_SECONDS)
    for (const { clip, ageOffset = 0 } of aura(feet, fade, frame)) {
      paintBattleClip(layers, clip, frame.nowMs / 1000 + ageOffset, frame.warnings, frame.reduceFlash)
    }
  })
}
