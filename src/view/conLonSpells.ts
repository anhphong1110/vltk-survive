import { BOOKS, type Flipbook } from '../art/effects/flipbook'
import { TALISMAN_FALL } from '../art/effects/talisman'
import { HIP_ABOVE_CENTER } from '../art/figures/hero'
import type { Figure } from '../art/figures/types'
import { skillById } from '../data/skills'
import { VARIANT_TUNING } from '../data/variants'
import { formOf, type SkillRank } from '../rules/form'
import type { Point } from '../sim/arena'
import type { SimEvent, Target } from '../sim/world'
import { chestOf } from './anchors'
import { sized, type Clip } from './clips'

type Cast = Extract<SimEvent, { type: 'cast' }>
type Explosion = Extract<SimEvent, { type: 'explosion' }>

export interface Caster {
  hero: Point
  tip: Point
  figure: Figure
}

const FORM_SCALE = [1, 1.1, 1.2, 1.32]
export const TINTS = { molten: 0xffdf9c, azure: 0x9fe6ff, jade: 0xa4ffb8, dim: 0xe8ddc4 }
const HOP_DELAY = 0.03
const BOLT_REACH = 512 / 492
const ARRAY_REACH = 384 / 364
const GUST_REACH = 384 / 368
const GUST_FLATNESS = 134 / 184
const ARRAY_LIFT = 1.15
const CRATER_REACH = 320 / 236
const PILLAR_STAGGER = 0.012
const TURN = Math.PI * 2
const GALES = 6
const MARK_BLAST = VARIANT_TUNING.loiAn.blastRadius

export const growth = (level: SkillRank) => FORM_SCALE[formOf(level) - 1]
const feetOf = ({ x, y }: Point): Point => ({ x, y: y + 8 })
const bodyOf = (target: Target, figure: Figure): Point => (target.kind ? chestOf(target, figure) : target)

export const CAST_AURA_LIFE = 0.4

const castAura = (scale: number): Clip => ({
  ...sized(BOOKS.cast, 104 * scale), at: { x: 0, y: -HIP_ABOVE_CENTER }, life: CAST_AURA_LIFE, follow: true, alpha: 0.9,
})

const gustAt = (at: Point, radius: number): Clip => {
  const { book, width, height } = sized(BOOKS.gust, radius * 2 * GUST_REACH)
  return { book, width, height: height / GUST_FLATNESS, at, life: 0.48, layer: 'ground' }
}

export function arrayOf(book: Flipbook, radius: number) {
  const { width, height } = sized(book, radius * 2 * ARRAY_REACH)
  return { book, width, height: height * ARRAY_LIFT }
}

const scorchAt = (at: Point, width: number, delay: number): Clip => ({
  ...sized(BOOKS.scorch, width), at, life: 1.4, delay, layer: 'ground', glow: 0.3, extra: true,
})

function chain(event: Cast, { hero, tip, figure }: Caster): Clip[] {
  const { variant, points } = event
  const scale = growth(event.level)
  const fromHero = event.x === hero.x && event.y === hero.y
  const thickness = variant === 'lienHoan' ? 1.35 : variant === 'loiAn' ? 0.75 : 1
  const tint = variant === 'lienHoan' ? TINTS.molten : variant === 'loiAn' ? TINTS.azure : undefined
  const clips: Clip[] = fromHero ? [castAura(scale), { ...sized(BOOKS.burst, 40 * scale), at: tip, life: 0.22 }] : []
  const seen = new Set<string>()
  let from = fromHero ? tip : chestOf(event, figure)
  points.forEach((point, hop) => {
    const to = chestOf(point, figure)
    const [dx, dy] = [to.x - from.x, to.y - from.y]
    const length = Math.hypot(dx, dy)
    const delay = hop * HOP_DELAY
    clips.push({
      book: BOOKS.bolt,
      at: { x: from.x + dx / 2, y: from.y + dy / 2 },
      width: length * BOLT_REACH,
      height: Math.min(58, 30 + length * 0.2) * scale * thickness,
      angle: Math.atan2(dy, dx),
      life: 0.32,
      delay,
      tint,
      glow: 0.35,
    })
    if (point.kind) {
      const spot = `${Math.round(point.x)}:${Math.round(point.y)}`
      clips.push({ ...sized(BOOKS.burst, 62 * scale * thickness), at: to, life: 0.4, delay, from: 0.5, tint })
      if (variant === 'lienHoan') {
        clips.push(
          { ...sized(BOOKS.clap, 84 * scale), at: feetOf(point), life: 0.6, delay, tint, extra: true },
          scorchAt(feetOf(point), 62 * scale, delay),
        )
      }
      if (variant === 'loiAn') clips.push({ ...sized(BOOKS.cast, 76 * scale), at: to, life: 0.5, delay, tint })
      if (variant === 'hoiLoi' && seen.has(spot)) {
        clips.push({ ...sized(BOOKS.slant, 62 * scale), at: to, life: 0.3, delay }, { ...sized(BOOKS.orb, 66 * scale), at: to, life: 0.5, delay })
      }
      seen.add(spot)
    }
    from = to
  })
  if (variant === 'hoiLoi' && points.length > 0 && seen.size > 0) {
    clips.push({ ...sized(BOOKS.orb, 74 * scale), at: from, life: 0.55, delay: points.length * HOP_DELAY })
  }
  return clips
}

function judgementAt(at: Point, radius: number, delay: number): Clip[] {
  return [
    { ...arrayOf(BOOKS.array, radius), at, life: 0.95, fps: 14, from: 0.55, layer: 'ground', glow: 0.12 },
    { ...sized(BOOKS.judgement, radius * 1.6 * CRATER_REACH), at, life: 0.78, delay },
    scorchAt(at, radius * 1.4, delay + 0.4),
  ]
}

function talisman(event: Cast): Clip[] {
  const { variant, points, radius } = event
  const clips = [castAura(growth(event.level))]
  for (const { x, y } of points) {
    const at = { x, y }
    if (variant === 'phongAn') {
      clips.push(
        { ...sized(BOOKS.bind, radius * 1.6), at: { x, y: y - radius * 0.35 }, life: 0.95 },
        { ...gustAt(at, radius), tint: TINTS.jade },
      )
      continue
    }
    clips.push(...judgementAt(at, radius, TALISMAN_FALL))
    if (variant === 'noPhu') {
      clips.push(
        { ...sized(BOOKS.chaos, radius * 1.75), at: { x, y: y - radius * 0.5 }, life: 1.05, delay: 0.28, from: 1.5 },
        { ...sized(BOOKS.clap, radius * 2.3), at, life: 0.8, delay: 0.12, extra: true },
      )
    } else clips.push({ ...sized(BOOKS.ward, radius * 2), at, life: 0.9 })
  }
  return clips
}

function wind(event: Cast, { hero }: Caster): Clip[] {
  const { variant, radius } = event
  const scale = growth(event.level)
  const at = { x: event.x, y: event.y }
  const own = at.x === hero.x && at.y === hero.y
  const body = own ? { at: { x: 0, y: 10 }, follow: true } : { at: feetOf(at) }
  const gust = gustAt(at, radius)
  const aura = own ? [castAura(scale)] : []
  if (variant === 'hutVao') {
    return [
      ...aura,
      { ...gust, reverse: true, life: 0.7, tint: 0xf6f29a },
      { ...sized(BOOKS.funnel, 116 * scale), ...body, life: 0.95, fps: 16, from: 0.6, alpha: 0.88, glow: 0.3 },
      { ...sized(BOOKS.orb, 92 * scale), ...body, at: { x: body.at.x, y: body.at.y - 24 }, life: 0.55, delay: 0.45, extra: true },
    ]
  }
  if (variant === 'dayRa') {
    const gales = Array.from({ length: GALES }, (_, index): Clip => {
      const bearing = (index / GALES) * TURN + 0.26
      const [dx, dy] = [Math.cos(bearing), Math.sin(bearing)]
      return {
        ...sized(BOOKS.gale, 50 * scale),
        at: { x: at.x + dx * 24, y: at.y + dy * 18 + 8 },
        travel: { x: dx * (radius * 0.9 - 24), y: dy * (radius * 0.9 - 18) },
        life: 0.72, fps: 20, from: 0.5, glow: 0.3,
      }
    })
    return [...aura, gust, ...gales]
  }
  if (variant === 'hoThe') {
    return [
      ...aura,
      { ...gust, tint: TINTS.azure },
      { ...sized(BOOKS.burst, 104 * scale), ...body, at: { x: body.at.x, y: body.at.y - 24 }, life: 0.45, tint: TINTS.azure },
    ]
  }
  return [...aura, gust, { ...sized(BOOKS.vortex, 122 * scale), ...body, life: 0.85, from: 0.7, alpha: 0.92 }]
}

export function pillarAt(at: Point, scale: number, delay: number, extra = false): Clip {
  return { ...sized(BOOKS.pillar, 74 * scale), at, life: 0.42, delay, glow: 0.35, extra }
}

function heaven(event: Cast): Clip[] {
  const { variant, points, radius } = event
  const scale = growth(event.level)
  const clips = variant === 'truyKich' && points.length > 0 ? [] : [castAura(scale)]
  points.forEach((point, index) => {
    const at = feetOf(point)
    if (variant === 'muaSet') {
      const delay = (index % 8) * PILLAR_STAGGER
      clips.push(
        { ...sized(BOOKS.slant, 96 * scale), at, life: 0.4, delay, glow: 0.35 },
        { ...sized(BOOKS.burst, radius * 1.7), at, life: 0.4, delay: delay + 0.1, from: 0.5 },
        scorchAt(at, radius * 1.2, delay + 0.1),
      )
      return
    }
    const delay = index * PILLAR_STAGGER
    clips.push(
      pillarAt(at, scale, delay),
      { ...sized(BOOKS.clap, radius * 2.7), at, life: 0.8, delay: delay + 0.05, from: 0.6 },
      scorchAt(at, radius * 1.7, delay + 0.1),
    )
    if (variant === 'truyKich') clips.push({ ...sized(BOOKS.orb, radius * 1.7), at: { x: at.x, y: at.y - 14 }, life: 0.5, delay, tint: TINTS.molten })
  })
  return clips
}

const CASTS: Record<string, (event: Cast, caster: Caster) => Clip[]> = {
  lienLoi: chain,
  tranPhu: talisman,
  loiTrong: wind,
  thienKiep: heaven,
}

export const castClips = (event: Cast, caster: Caster): Clip[] => CASTS[event.skillId]?.(event, caster) ?? []

export function skyBoltClips(target: Target, figure: Figure): Clip[] {
  const to = bodyOf(target, figure)
  return [
    pillarAt(feetOf(target), 0.8, TALISMAN_FALL),
    { ...sized(BOOKS.burst, 54), at: to, life: 0.35, delay: TALISMAN_FALL, extra: true },
  ]
}

export function explosionClips({ x, y, radius, skillId, hostile }: Explosion): Clip[] {
  if (hostile || !skillId || !(skillId in CASTS)) return []
  const at = { x, y }
  if (isTrapBlast(skillId, radius)) return judgementAt(at, radius, 0)
  if (skillId === 'lienLoi' && radius === MARK_BLAST) {
    return [
      { ...sized(BOOKS.burst, radius * 3), at: { x, y: y - 12 }, life: 0.45, from: 0.4 },
      { ...sized(BOOKS.clap, radius * 2.6), at: feetOf(at), life: 0.7 },
    ]
  }
  return [{ ...sized(BOOKS.burst, radius * 1.9), at: { x, y: y - 8 }, life: 0.35, from: 0.5, alpha: 0.8, tint: TINTS.dim, extra: true }]
}

export const isTrapBlast = (skillId: string | null, radius: number) =>
  skillId === 'tranPhu' && radius === skillById('tranPhu').levels[0].radius * VARIANT_TUNING.buaBay.radiusScale
