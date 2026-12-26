import type { Point } from '../../src/sim/arena'

export type Spell = 'lienLoi' | 'thienKiep'

export const SPELLS: readonly Spell[] = ['lienLoi', 'thienKiep']
export const SPELL_NAMES: Record<Spell, string> = { lienLoi: 'Thiên Tế Tấn Lôi', thienKiep: 'Lôi Động Cửu Thiên' }
export const SPELL_LENGTH = 1.1

export interface Beat {
  kind: 'start' | 'bolt' | 'impact'
  from: Point
  to: Point
}

const CHAIN = { hops: 5, reach: 150, gap: 0.07, bolt: 0.16, impact: 0.22 }
const STRIKES = { count: 6, reach: 220, spread: 36, delay: 0.15, gap: 0.11, bolt: 0.1, impact: 0.3 }
const START_TIME = 0.18
const SKY_HEIGHT = 190
const CHEST = 20
const FOOTING = 4

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const during = (time: number, from: number, length: number) => time >= from && time < from + length

function chainTargets(foes: readonly Point[], from: Point): Point[] {
  const left = [...foes]
  const picked: Point[] = []
  let at = from
  while (picked.length < CHAIN.hops) {
    left.sort((a, b) => distance(a, at) - distance(b, at))
    const next = left[0]
    if (!next || distance(next, at) > CHAIN.reach) break
    picked.push(left.shift()!)
    at = next
  }
  return picked
}

function strikeTargets(foes: readonly Point[], from: Point): Point[] {
  const picked: Point[] = []
  const near = foes.filter(f => distance(f, from) <= STRIKES.reach)
  near.sort((a, b) => distance(a, from) - distance(b, from))
  for (const foe of near) {
    if (picked.length === STRIKES.count) break
    if (picked.every(p => distance(p, foe) >= STRIKES.spread)) picked.push(foe)
  }
  return picked
}

export const pickTargets = (spell: Spell, foes: readonly Point[], from: Point): Point[] =>
  spell === 'lienLoi' ? chainTargets(foes, from) : strikeTargets(foes, from)

function chainBeats(tip: Point, targets: readonly Point[], time: number): Beat[] {
  const points = [tip, ...targets.map(t => ({ x: t.x, y: t.y - CHEST }))]
  return points.slice(1).flatMap((to, i) => {
    const from = points[i]!
    const at = i * CHAIN.gap
    const beats: Beat[] = []
    if (during(time, at, CHAIN.bolt)) beats.push({ kind: 'bolt', from, to })
    if (during(time, at, CHAIN.impact)) beats.push({ kind: 'impact', from, to })
    return beats
  })
}

function strikeBeats(targets: readonly Point[], time: number): Beat[] {
  return targets.flatMap((target, i) => {
    const to = { x: target.x, y: target.y - FOOTING }
    const from = { x: to.x, y: to.y - SKY_HEIGHT }
    const at = STRIKES.delay + i * STRIKES.gap
    const beats: Beat[] = []
    if (during(time, at, STRIKES.bolt)) beats.push({ kind: 'bolt', from, to })
    if (during(time, at, STRIKES.impact)) beats.push({ kind: 'impact', from, to })
    return beats
  })
}

export function beats(spell: Spell, tip: Point, targets: readonly Point[], time: number): Beat[] {
  if (time < 0 || time >= SPELL_LENGTH) return []
  const start: Beat[] = during(time, 0, START_TIME) ? [{ kind: 'start', from: tip, to: tip }] : []
  const body = spell === 'lienLoi' ? chainBeats(tip, targets, time) : strikeBeats(targets, time)
  return [...start, ...body]
}

const CELL = 256
const COLUMNS = { start: 0, bolt: 1, impact: 2 } as const
const SIZES = { start: 46, impact: 46, chainThickness: 44, strikeWidth: 72 }

export function drawBeats(
  ctx: CanvasRenderingContext2D,
  sheet: HTMLImageElement | undefined,
  spell: Spell,
  list: readonly Beat[],
) {
  if (!sheet) return
  const sy = SPELLS.indexOf(spell) * CELL
  for (const { kind, from, to } of list) {
    const sx = COLUMNS[kind] * CELL
    if (kind !== 'bolt') {
      const size = SIZES[kind]
      ctx.drawImage(sheet, sx, sy, CELL, CELL, to.x - size / 2, to.y - size / 2, size, size)
    } else if (spell === 'thienKiep') {
      const width = SIZES.strikeWidth
      ctx.drawImage(sheet, sx, sy, CELL, CELL, to.x - width / 2, from.y, width, to.y - from.y)
    } else {
      const thickness = SIZES.chainThickness
      ctx.save()
      ctx.translate(from.x, from.y)
      ctx.rotate(Math.atan2(to.y - from.y, to.x - from.x))
      ctx.drawImage(sheet, sx, sy, CELL, CELL, 0, -thickness / 2, distance(from, to), thickness)
      ctx.restore()
    }
  }
}
