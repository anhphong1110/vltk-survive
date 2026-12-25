import { PERKS, type PerkId } from '../../src/data/perks'
import { THO_SKILLS } from '../../src/data/skills/tho'
import { huntBolts, rainBolts, returningHits, VARIANT_TUNING, type VariantId } from '../../src/data/variants'
import type { Point } from '../../src/sim/arena'
import type { Shot, Warning } from './hazards'

export type EffectId =
  | 'lienLoi' | 'tuLoi' | 'thienKiep' | 'loiTrong' | 'trongTran' | 'duAm' | 'tranPhu' | 'hoThanPhu' | 'danLoi'

export type Rank = 1 | 4 | 7 | 10

export interface Cue {
  id: EffectId
  rank: Rank
  targets: readonly Point[]
  lean: boolean
  reduceFlash: boolean
  variant?: VariantId
  hazards?: { warnings: readonly Warning[]; shots: readonly Shot[] }
}

export interface Anchors {
  feet: Point
  tip: Point
}

export interface Part {
  key: string
  from: Point
  to: Point
  delay: number
  length: number
  size: number
  follow?: keyof Anchors
}

export const RANKS: readonly Rank[] = [1, 4, 7, 10]

const PERK_LEVEL: Record<Rank, number> = { 1: 0, 4: 1, 7: 2, 10: 4 }
const ORIGIN: Point = { x: 0, y: 0 }
const UNANCHORED: Anchors = { feet: ORIGIN, tip: ORIGIN }
const BODY_SPAN = 0.9
const SKY_HEIGHT = 190
const SPREAD = 36

const skillLevel = (id: string, rank: Rank) => THO_SKILLS.find(skill => skill.id === id)!.levels[rank - 1]!
const perkValue = (id: PerkId, rank: Rank) => PERKS.find(perk => perk.id === id)!.values[PERK_LEVEL[rank]]!
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const nearestTo = (from: Point, foes: readonly Point[]) =>
  [...foes].sort((a, b) => distance(a, from) - distance(b, from))
const cycle = (list: readonly Point[], count: number) =>
  list.length ? Array.from({ length: count }, (_, i) => list[i % list.length]!) : []

export function ringRadius(rank: Rank, variant?: VariantId) {
  const { radius } = skillLevel('loiTrong', rank)
  if (variant === 'hutVao') return Math.round(radius * VARIANT_TUNING.hutVao.radiusScale)
  if (variant === 'hoThe') return Math.round(radius * VARIANT_TUNING.hoThe.radiusScale)
  return radius
}

function chain(rank: Rank, variant: VariantId | undefined, foes: readonly Point[], from: Point) {
  const { count, radius } = skillLevel('lienLoi', rank)
  const reach = variant === 'lienHoan' ? radius * VARIANT_TUNING.lienHoan.hopScale : radius
  const hits = variant === 'hoiLoi' ? returningHits(count) : count
  const left = [...foes]
  const picked: Point[] = []
  let at = from
  while (picked.length < hits) {
    const next = nearestTo(at, left)[0]
    if (!next || distance(next, at) > reach) break
    left.splice(left.indexOf(next), 1)
    picked.push(next)
    at = next
  }
  return variant === 'hoiLoi' ? cycle(picked, hits) : picked
}

function spreadOut(foes: readonly Point[], count: number) {
  const picked: Point[] = []
  for (const foe of foes) {
    if (picked.length === count) break
    if (picked.every(p => distance(p, foe) >= SPREAD)) picked.push(foe)
  }
  return picked
}

function storm(rank: Rank, variant: VariantId | undefined, near: readonly Point[]) {
  const { count } = skillLevel('thienKiep', rank)
  if (variant === 'muaSet') {
    const bolts = rainBolts(count)
    if (near.length < bolts) return cycle(near, bolts)
    return Array.from({ length: bolts }, (_, i) => near[Math.floor((i * near.length) / bolts)]!)
  }
  if (variant === 'truyKich') {
    return cycle(near, Math.min(huntBolts(count), near.length * VARIANT_TUNING.truyKich.boltsPerTarget))
  }
  if (variant === 'loiTran') {
    const { radius, targets } = VARIANT_TUNING.loiTran
    const around = (centre: Point) => near.filter(foe => distance(foe, centre) <= radius)
    const densest = near.reduce<Point[]>((best, foe) => (around(foe).length > best.length ? around(foe) : best), [])
    return densest.slice(0, targets)
  }
  return spreadOut(near, count)
}

function talismans(rank: Rank, variant: VariantId | undefined, near: readonly Point[]) {
  if (variant === 'noPhu' || variant === 'phongAn') return near.slice(0, 1)
  if (variant === 'buaBay') return cycle(near, VARIANT_TUNING.buaBay.maxTraps)
  return near.slice(0, skillLevel('tranPhu', rank).count)
}

export function effectTargets(
  id: EffectId,
  rank: Rank,
  variant: VariantId | undefined,
  foes: readonly Point[],
  from: Point,
): Point[] {
  const near = nearestTo(from, foes)
  if (id === 'lienLoi') return chain(rank, variant, foes, from)
  if (id === 'thienKiep') return storm(rank, variant, near)
  if (id === 'tranPhu') return talismans(rank, variant, near)
  if (id === 'danLoi') return near.slice(0, perkValue('danLoi', rank).count)
  if (id === 'loiTrong' || id === 'duAm') {
    const radius = ringRadius(rank, id === 'loiTrong' ? variant : undefined)
    return near.filter(foe => distance(foe, from) <= radius)
  }
  return []
}

const part = (key: string, from: Point, to: Point, delay: number, length: number, size = 0): Part =>
  ({ key, from, to, delay, length, size })
const on = (key: string, at: Point, delay: number, length: number, size = 0) => part(key, at, at, delay, length, size)
const followed = (follow: keyof Anchors, planned: Part): Part => ({ ...planned, follow })
const step = (gap: number, count: number) => Math.min(gap, BODY_SPAN / Math.max(1, count))

function lienLoi(c: Cue, { tip }: Anchors): Part[] {
  const gap = step(0.07, c.targets.length)
  return c.targets.flatMap((to, i) => {
    const at = 0.1 + i * gap
    const hop = part('path', c.targets[i - 1] ?? tip, to, at, 0.16)
    const hit = [i ? hop : followed('tip', hop), on('hit', to, at, 0.22)]
    return c.variant === 'loiAn' ? [...hit, on('mark', to, at + 0.1, 1.2)] : hit
  })
}

function thienKiep(c: Cue, { feet }: Anchors): Part[] {
  const gap = step(0.11, c.targets.length)
  const zone = c.variant === 'loiTran'
  const { duration, interval, radius } = VARIANT_TUNING.loiTran
  const pulses = zone ? Math.round(duration / interval) : 1
  const strikes = Array.from({ length: pulses }, (_, pulse) =>
    c.targets.flatMap((to, i) => {
      const at = 0.15 + pulse * interval + (zone ? 0 : i * gap)
      const sky = { x: to.x, y: to.y - SKY_HEIGHT }
      return [part('sky', sky, to, at, 0.1), on('hit', to, at, 0.3)]
    }),
  ).flat()
  return zone ? [on('zone', c.targets[0] ?? feet, 0, duration, radius), ...strikes] : strikes
}

function tranPhu(c: Cue): Part[] {
  const gap = step(0.15, c.targets.length)
  const { radius } = skillLevel('tranPhu', c.rank)
  const arm = c.variant === 'buaBay' ? VARIANT_TUNING.buaBay.armTime + 0.3 : 0.3
  const size = c.variant === 'noPhu' ? radius * VARIANT_TUNING.noPhu.radiusScale : radius
  return c.targets.flatMap((to, i) => {
    const at = 0.1 + i * gap
    const blast = [
      on('talisman', to, at, arm),
      on('hit', to, at + arm, 0.3, size),
      on('dust', to, at + arm, 0.5, size),
    ]
    if (c.variant !== 'phongAn') return blast
    const { radiusScale, duration } = VARIANT_TUNING.phongAn
    return [...blast, on('zone', to, at + arm, duration, radius * radiusScale)]
  })
}

function shifted(from: Point, foe: Point, travel: number): Point {
  const gap = distance(from, foe) || 1
  return { x: foe.x + ((foe.x - from.x) / gap) * travel, y: foe.y + ((foe.y - from.y) / gap) * travel }
}

const onBody = (key: string, { feet }: Anchors, delay: number, length: number, size = 0) =>
  followed('feet', on(key, feet, delay, length, size))

function drumWave(c: Cue, anchors: Anchors, variant: VariantId | undefined): Part[] {
  const { feet } = anchors
  const radius = ringRadius(c.rank, variant)
  const hits = c.targets.map(to => on('hit', to, 0.2, 0.25))
  const wave = [on(`ring/${radius}`, feet, 0.1, 0.45, radius), ...hits]
  if (variant === 'hoThe') return [...wave, onBody('shield', anchors, 0.1, VARIANT_TUNING.hoThe.duration)]
  if (variant === 'dayRa') {
    const { distance: push } = VARIANT_TUNING.dayRa
    return [...wave, ...c.targets.map(foe => part('push', foe, shifted(feet, foe, push), 0.2, 0.4))]
  }
  if (variant === 'hutVao') {
    const { distance: pull, keep } = VARIANT_TUNING.hutVao
    const drawn = (foe: Point) => shifted(feet, foe, -Math.max(0, Math.min(pull, distance(feet, foe) - keep)))
    return [...wave, ...c.targets.map(foe => part('pull', foe, drawn(foe), 0.2, 0.4))]
  }
  return wave
}

function duAm(c: Cue, anchors: Anchors): Part[] {
  const radius = ringRadius(c.rank)
  const echoes = Array.from({ length: perkValue('duAm', c.rank).count }, (_, i) =>
    onBody('echo', anchors, 0.55 + i * 0.3, 0.45, radius),
  )
  return [...drumWave(c, anchors, undefined), ...echoes]
}

function danLoi(c: Cue, { feet }: Anchors): Part[] {
  const blast = c.targets[0] ?? feet
  const bolts = Array.from({ length: perkValue('danLoi', c.rank).count }, (_, i) => {
    const to = c.targets[i + 1] ?? { x: blast.x + (i - 1) * 28, y: blast.y + 12 }
    return part('bolt', blast, to, 0.4 + i * 0.12, 0.2)
  })
  return [on('talisman', blast, 0, 0.4), ...bolts]
}

const BODIES: Record<EffectId, (c: Cue, anchors: Anchors) => Part[]> = {
  lienLoi,
  thienKiep,
  tranPhu,
  loiTrong: (c, anchors) => drumWave(c, anchors, c.variant),
  duAm,
  danLoi,
  tuLoi: (_, anchors) => [onBody('charge', anchors, 0, 1)],
  trongTran: (_, anchors) => [onBody('drum', anchors, 0, 1.2)],
  hoThanPhu: (_, anchors) => [onBody('shield', anchors, 0, 1.2)],
}

function layers(c: Cue, anchors: Anchors): Part[] {
  const onFoe = (key: string, foe: Point | undefined, delay: number, length: number) =>
    foe ? on(key, foe, delay, length) : onBody(key, anchors, delay, length)
  const added: Part[] = []
  if (c.rank >= 7) added.push(onFoe('trait', c.targets[0], 0.2, 0.6))
  if (c.rank >= 10) added.push(onFoe('burst', c.targets.at(-1), 0.45, 0.5))
  if (!c.lean) added.push(onBody('leaf', anchors, 0, 0.9), onFoe('spark', c.targets[0], 0.25, 0.3))
  return added
}

function flashes(body: readonly Part[], tip: Point): Part[] {
  const struck = body.filter(p => p.key === 'hit').map(p => on('flash', p.to, p.delay, 0.1))
  return [followed('tip', on('flash', tip, 0.1, 0.1)), ...struck]
}

export function plan(c: Cue, anchors: Anchors = UNANCHORED): Part[] {
  const body = BODIES[c.id](c, anchors)
  return [
    followed('tip', on('cast', anchors.tip, 0, 0.18)),
    ...body,
    ...layers(c, anchors),
    ...(c.reduceFlash ? [] : flashes(body, anchors.tip)),
    on('arrow', anchors.feet, 0, 0),
    on('warning', anchors.feet, 0, 0),
  ]
}

export const sequence = (c: Cue): string[] => plan(c).map(p => p.key)

export const planLength = (parts: readonly Part[]) => Math.max(...parts.map(p => p.delay + p.length))
