import { BOOKS } from '../../art/effects/flipbook.ts'
import { HIP_ABOVE_FEET } from '../../art/figures/hero.ts'
import type { Point } from '../../art/point.ts'
import type { BuffSkillId, SkillId } from '../../contracts/skills.ts'
import type { WorldSnapshot } from '../../contracts/snapshot.ts'
import { LEGENDARY_SPECS_BY_ID } from '../../data/gear/legendaries.ts'
import type { HeroBuild } from '../../shell/battleRenderer.ts'
import { toStage } from '../../shell/groundProjection.ts'
import { interpolate } from '../draw/interpolate.ts'
import type { Bounds } from '../geometry/telegraphShape.ts'
import type { BattleLayers } from '../layers.ts'
import { paintBattleClip, sized, type Clip } from './clips.ts'
import { LIET_HOA_AURAS } from './lietHoa/buffs.ts'
import { sheetClip } from './sheetClips.ts'
import type { FrostPatch } from './skillMemory.ts'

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

export interface AuraFrame {
  nowMs: number
  alpha: number
  warnings: readonly Bounds[]
  lean: boolean
  calm: boolean
  reduceFlash: boolean
  buffScales?: ReadonlyMap<SkillId, number>
}

export interface Worn {
  clip: Clip
  ageOffset?: number
}

export type Aura = (feet: Point, fade: number, frame: AuraFrame) => Worn[]

const glowOf = (strength: number, { lean, calm }: AuraFrame) => (lean || calm ? 0 : strength)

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
      still: frame.calm,
      alpha: fade,
      glow: glowOf(GUARD_GLOW, frame),
    },
  }))
}

const orbs: Aura = (feet, fade, frame) => {
  const bob = frame.calm ? 0 : ORB_BOB * Math.sin((2 * Math.PI * frame.nowMs) / ORB_BOB_MS)
  return [-ORB_SIDE, ORB_SIDE].map((side, index) => ({
    clip: {
      ...sized(BOOKS.orb, ORB_WIDTH),
      at: { x: feet.x + side, y: feet.y - ORB_HEIGHT + bob },
      layer: 'air',
      life: Number.POSITIVE_INFINITY,
      fps: WORN_FPS,
      still: frame.calm,
      alpha: fade,
      glow: glowOf(ORB_GLOW, frame),
    },
    ageOffset: (index * ORB_FRAME_GAP) / WORN_FPS,
  }))
}

const armor: Aura = (feet, fade, { calm }) => {
  const cue = {
    sheet: 'thunder/banThachLoiGiap',
    at: { x: feet.x, y: feet.y - ARMOR_HEIGHT },
    radius: ARMOR_RADIUS,
    alpha: ARMOR_ALPHA * fade,
    lifeMs: Infinity,
  } as const
  return [{ clip: { ...sheetClip(cue), still: calm } }]
}

const AURAS: Partial<Record<BuffSkillId, Aura>> = {
  hoTheLoiCuong: guard,
  danLoiQuyNguyen: orbs,
  banThachLoiGiap: armor,
  ...LIET_HOA_AURAS,
}

const PATCH_SPACING_SU = 22
const MAX_PATCHES = 64
const PATCH_ALPHA = 0.55

export function drawFrostTrail(
  layers: BattleLayers,
  { hero, elapsedSeconds }: Readonly<WorldSnapshot>,
  build: HeroBuild,
  trail: FrostPatch[],
  { warnings, lean, calm, reduceFlash }: AuraFrame,
): void {
  const { trailRadius, trailSeconds } = LEGENDARY_SPECS_BY_ID.hanBangLy.params
  const worn = build.gear.legendaryEffectIds.includes('hanBangLy')
  if (worn && (hero.x !== hero.previousX || hero.z !== hero.previousZ)) {
    const latest = trail.at(-1)
    if (latest && Math.hypot(hero.x - latest.x, hero.z - latest.z) < PATCH_SPACING_SU) latest.born = elapsedSeconds
    else trail.push({ x: hero.x, z: hero.z, born: elapsedSeconds })
  }
  const live = trail.filter(({ born }) => elapsedSeconds - born < trailSeconds).slice(-MAX_PATCHES)
  trail.splice(0, trail.length, ...live)
  for (const { x, z, born } of trail) {
    const cue = {
      sheet: 'thunder/frost',
      at: toStage(x, z),
      radius: trailRadius,
      alpha: PATCH_ALPHA,
      lifeMs: trailSeconds * 1000,
      ground: true,
    } as const
    const clip = { ...sheetClip(cue), still: calm || lean }
    paintBattleClip(layers, clip, elapsedSeconds - born, warnings, reduceFlash)
  }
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
