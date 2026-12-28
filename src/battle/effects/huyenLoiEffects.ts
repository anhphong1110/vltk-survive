import { BOOKS } from '../../art/effects/flipbook.ts'
import { HIP_ABOVE_FEET } from '../../art/figures/hero.ts'
import type { Point } from '../../art/point.ts'
import type { SkillId } from '../../contracts/skills.ts'
import { toStage, type GroundPoint } from '../../shell/groundProjection.ts'
import { groundClip, sized, type Clip } from './clips.ts'
import { CALM_LIFE_MS, isCalm, type EffectContext, type GroundArea } from './effectTypes.ts'

const CAST_AURA_WIDTH = 208
const PILLAR_WIDTH = 148
const SLANT_WIDTH = 192
const BURST_WIDTH = 124
const ORB_WIDTH = 184
const VORTEX_WIDTH = 244
const CRATER_REACH = 320 / 236
const BOLT_REACH = 512 / 492

const onHip = { x: 0, y: -HIP_ABOVE_FEET }

const castAura = (): Clip => ({
  ...sized(BOOKS.cast, CAST_AURA_WIDTH), at: onHip, life: 0.4, follow: true, alpha: 0.9,
})

const orbOnHero = (): Clip => ({ ...sized(BOOKS.orb, ORB_WIDTH), at: onHip, life: 0.55, follow: true })

export function pillarAt(at: Point, scale: number, delay: number, extra = false): Clip {
  return { ...sized(BOOKS.pillar, PILLAR_WIDTH * scale), at, life: 0.42, delay, glow: 0.35, extra }
}

const judgementAt = (at: Point, radius: number): Clip => ({
  ...sized(BOOKS.judgement, radius * 1.6 * CRATER_REACH), at, life: 0.78,
})

const clapAt = (at: Point, width: number): Clip => ({ ...sized(BOOKS.clap, width), at, life: 0.8, from: 0.6 })

const scorchAt = (at: Point, width: number, delay: number): Clip => ({
  ...sized(BOOKS.scorch, width), at, life: 1.4, delay, layer: 'ground', glow: 0.3, extra: true,
})

function midConeOf({ x, z, radius, facing }: GroundArea): Point {
  const reach = facing === undefined ? 0 : radius / 2
  return toStage(x + Math.cos(facing ?? 0) * reach, z + Math.sin(facing ?? 0) * reach)
}

type SkillClips = (area: GroundArea, at: Point) => Clip[]

// tranPhu and thienLoiVong leave their arrays to drawFields, which keeps them up as long as the field lasts
const SKILL_CLIPS: Partial<Record<SkillId, SkillClips>> = {
  loiTrong: (area) => [
    { ...groundClip('gust', area), life: 0.48, layer: 'ground' },
    { ...sized(BOOKS.vortex, VORTEX_WIDTH), at: { x: 0, y: 0 }, follow: true, life: 0.85, from: 0.7, alpha: 0.92 },
  ],
  tranPhu: ({ radius }, at) => [judgementAt(at, radius)],
  thienTeTanLoi: ({ radius }, at) => [
    pillarAt(at, 1, 0),
    { ...clapAt(at, radius * 2.7), delay: 0.05 },
    scorchAt(at, radius * 1.7, 0.1),
    { ...sized(BOOKS.slant, SLANT_WIDTH), at, life: 0.4, delay: 0.07, glow: 0.35 },
  ],
  nguLoiOanhDinh: ({ radius }, at) => [judgementAt(at, radius), pillarAt(at, 1, 0)],
  hoTheLoiCuong: () => [castAura()],
  danLoiQuyNguyen: () => [orbOnHero(), castAura()],
  loiKiemTran: () => [orbOnHero()],
  lietDiaChan: (area) => [clapAt(midConeOf(area), area.radius)],
  loiTruongTran: (_area, at) => [pillarAt(at, 1, 0)],
  banThachLoiGiap: ({ radius }) => [
    { ...sized(BOOKS.ward, radius * 2), at: { x: 0, y: 0 }, follow: true, life: 0.9 },
  ],
}

function restrained(clips: Clip[], context: EffectContext): Clip[] {
  if (!isCalm(context)) return clips
  return clips
    .filter(({ delay }) => !delay)
    .slice(0, 1)
    .map((clip) => ({ ...clip, glow: 0, life: Math.min(clip.life, CALM_LIFE_MS / 1000) }))
}

export function huyenLoiClips(skillId: SkillId, area: GroundArea, context: EffectContext): Clip[] {
  return restrained(SKILL_CLIPS[skillId]?.(area, toStage(area.x, area.z)) ?? [], context)
}

function chestAt({ x, z }: GroundPoint): Point {
  const feet = toStage(x, z)
  return { x: feet.x, y: feet.y - HIP_ABOVE_FEET }
}

export function chainClips(from: GroundPoint, to: GroundPoint, context: EffectContext): Clip[] {
  const start = chestAt(from)
  const end = chestAt(to)
  const length = Math.hypot(end.x - start.x, end.y - start.y)
  return restrained(
    [
      {
        book: BOOKS.bolt,
        at: { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 },
        width: length * BOLT_REACH,
        height: Math.min(116, 60 + length * 0.2),
        angle: Math.atan2(end.y - start.y, end.x - start.x),
        life: 0.32,
        glow: 0.35,
      },
      { ...sized(BOOKS.burst, BURST_WIDTH), at: end, life: 0.4, from: 0.5 },
    ],
    context,
  )
}
