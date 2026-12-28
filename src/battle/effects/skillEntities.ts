import { BOOKS } from '../../art/effects/flipbook.ts'
import { flashAlpha } from '../../art/effects/painter.ts'
import { VFX_SHEETS } from '../../art/effects/vfxSheets.ts'
import { ELEMENT_COLORS } from '../../art/palette.ts'
import type { Point } from '../../art/point.ts'
import { FIXED_DT_SECONDS } from '../../contracts/constants.ts'
import type { SkillId, SkillVariantId } from '../../contracts/skills.ts'
import { ENTITY_FLAGS, type WorldSnapshot } from '../../contracts/snapshot.ts'
import type { HeroBuild } from '../../shell/battleRenderer.ts'
import { stageAngleOfGround, toStage, type GroundPoint } from '../../shell/groundProjection.ts'
import { interpolate } from '../draw/interpolate.ts'
import { shapePatches, type Bounds } from '../geometry/telegraphShape.ts'
import type { BattleLayers } from '../layers.ts'
import { groundClip, paintBattleClip, sized, type Clip } from './clips.ts'
import { asEffects, type BattleEffect, type GroundArea } from './effectTypes.ts'
import { chestAt } from './huyenLoi/shared.ts'
import { paintSheetClip, sheetClip } from './sheetClips.ts'
import { recordOf, type BladeSighting, type FieldSighting, type HitPoint, type SkillMemory } from './skillMemory.ts'
import { SKILL_VFX_SPECS, skillDelivery, skillDurationScale, skillExplosionRadiusSu } from './skillVfxCatalog.ts'

const ARRAY_FPS = 14
const ARRAY_ALPHA = 0.77
const NET_ALPHA = 0.84
const RIM_WIDTH_SU = 2
const RIM_ALPHA = 0.85
const EXPIRY_RATIO = 0.1
const BURST_WIDTH_PER_RADIUS = 2.4
const BURST_SECONDS = 0.24
const BLADE_LIFT = 28
const DIVE_MS = 120

export interface EntityFrame {
  world: Readonly<WorldSnapshot>
  build: HeroBuild
  memory: SkillMemory
  alpha: number
  seconds: number
  warnings: readonly Bounds[]
  calm: boolean
  reduceFlash: boolean
  play(effects: readonly BattleEffect[]): void
}

export const fieldKey = (uid: number): number => -uid

export function drawSkillEntities(layers: BattleLayers, frame: EntityFrame): ReadonlySet<number> {
  const drawn = new Set<number>()
  drawFieldArt(layers, frame, drawn)
  drawBladeArt(layers, frame, drawn)
  return drawn
}

function drawFieldArt(layers: BattleLayers, frame: EntityFrame, drawn: Set<number>): void {
  const { world, build, memory } = frame
  const { fields } = world
  const seen = new Set<number>()
  memory.elites.clear()
  for (let slot = 0; slot < fields.count; slot++) {
    const skillId = world.effectKinds[fields.kindIndex[slot]!]
    if (fields.hostile[slot] || (skillId !== 'tranPhu' && skillId !== 'thienLoiVong')) continue
    const uid = fields.uid[slot]!
    const sighting: FieldSighting = {
      skillId,
      variant: memory.fields.get(uid)?.variant ?? recordOf(memory, build, skillId).variant,
      x: fields.x[slot]!,
      z: fields.z[slot]!,
      radius: fields.radius[slot]!,
      remainingRatio: fields.remainingRatio[slot]!,
    }
    memory.fields.set(uid, sighting)
    seen.add(uid)
    drawn.add(fieldKey(uid))
    if (skillId === 'tranPhu') drawArray(layers, frame, sighting)
    else {
      drawNet(layers, frame, sighting)
      rememberStrong(frame)
    }
    if (frame.calm) drawRim(layers, sighting, ELEMENT_COLORS[SKILL_VFX_SPECS[skillId].element])
  }
  for (const [uid, sighting] of memory.fields) {
    if (seen.has(uid)) continue
    memory.fields.delete(uid)
    burstExpired(frame, sighting)
  }
}

function drawArray(layers: BattleLayers, { seconds, calm, reduceFlash }: EntityFrame, area: GroundArea): void {
  const { book, at, width, height } = groundClip('array', area)
  const index = calm ? Math.floor(book.frames / 2) : Math.floor(seconds * ARRAY_FPS) % book.frames
  const alpha = flashAlpha(ARRAY_ALPHA, reduceFlash)
  layers.playerFields.sprite(book.key, book.first + index, at.x, at.y, { width, height, alpha })
}

function drawNet(layers: BattleLayers, { seconds, calm, reduceFlash }: EntityFrame, { x, z, radius }: GroundArea): void {
  const cue = { sheet: 'thunder/thienLoiVong', at: toStage(x, z), radius, alpha: NET_ALPHA, lifeMs: Infinity } as const
  const clip = { ...sheetClip(cue), still: calm }
  paintSheetClip(layers.playerFields, clip, seconds, reduceFlash)
}

function drawRim(layers: BattleLayers, { x, z, radius }: GroundArea, color: number): void {
  const patches = shapePatches({ kind: 'circle', x, z, facing: 0, extentA: radius, extentB: 0 })
  for (const patch of patches) {
    layers.playerFields.outline(patch.map((point) => toStage(point.x, point.z)), RIM_WIDTH_SU, color, RIM_ALPHA)
  }
}

function rememberStrong({ world: { enemies }, memory }: EntityFrame): void {
  for (let slot = 0; slot < enemies.count; slot++) {
    if (enemies.flags[slot]! & (ENTITY_FLAGS.elite | ENTITY_FLAGS.boss)) memory.elites.add(enemies.uid[slot]!)
  }
}

function burstClips(skillId: SkillId, variant: SkillVariantId | null, at: Point, scale: number, calm: boolean): Clip[] {
  const radius = skillExplosionRadiusSu(skillId, variant)
  if (radius === undefined) return []
  const width = BURST_WIDTH_PER_RADIUS * radius * scale
  return [{ ...sized(BOOKS.burst, width), at, life: BURST_SECONDS, glow: calm ? 0 : undefined }]
}

function burstExpired(frame: EntityFrame, { skillId, variant, x, z, radius, remainingRatio }: FieldSighting): void {
  if (remainingRatio >= EXPIRY_RATIO) return
  const delivery = skillDelivery(skillId, variant)
  if (delivery?.kind !== 'zone') return
  frame.play(asEffects(burstClips(skillId, variant, toStage(x, z), radius / delivery.radius, frame.calm)))
}

function bladeSlots({ projectiles, effectKinds }: Readonly<WorldSnapshot>): number[] {
  const slots: number[] = []
  for (let slot = 0; slot < projectiles.count; slot++) {
    if (projectiles.hostile[slot] || !projectiles.passive[slot] || projectiles.radius[slot] === 0) continue
    if (effectKinds[projectiles.kindIndex[slot]!] === 'loiKiemTran') slots.push(slot)
  }
  return slots.sort((a, b) => projectiles.uid[a]! - projectiles.uid[b]!)
}

function lifted({ x, z }: GroundPoint): Point {
  const stage = toStage(x, z)
  return { x: stage.x, y: stage.y - BLADE_LIFT }
}

function ranFullCourse({ variant, born }: BladeSighting, { world, build }: EntityFrame): boolean {
  const delivery = skillDelivery('loiKiemTran', variant)
  if (delivery?.kind !== 'orbit') return false
  const seconds = delivery.durationSeconds * skillDurationScale('loiKiemTran', variant, build.manualIds)
  return (world.tick - born) * FIXED_DT_SECONDS >= seconds - delivery.tickSeconds / 2
}

function drawBladeArt(layers: BattleLayers, frame: EntityFrame, drawn: Set<number>): void {
  const { world, build, memory, alpha, seconds, warnings, calm, reduceFlash } = frame
  const { projectiles, hero } = world
  const heroX = interpolate(hero.previousX, hero.x, alpha)
  const heroZ = interpolate(hero.previousZ, hero.z, alpha)
  const slots = bladeSlots(world)
  const { frames, fps } = VFX_SHEETS['thunder/loiKiemTran']
  const seen = new Set<number>()
  slots.forEach((slot, rank) => {
    const uid = projectiles.uid[slot]!
    const x = interpolate(projectiles.previousX[slot]!, projectiles.x[slot]!, alpha)
    const z = interpolate(projectiles.previousZ[slot]!, projectiles.z[slot]!, alpha)
    const radius = projectiles.radius[slot]!
    const known = memory.blades.get(uid)
    memory.blades.set(uid, {
      variant: known?.variant ?? recordOf(memory, build, 'loiKiemTran').variant,
      x,
      z,
      radius,
      born: known?.born ?? world.tick,
    })
    seen.add(uid)
    drawn.add(uid)
    const angle = stageAngleOfGround(Math.atan2(z - heroZ, x - heroX) + Math.PI / 2)
    const cue = { sheet: 'thunder/loiKiemTran', at: lifted({ x, z }), radius, angle, lifeMs: Infinity } as const
    const offset = (rank * (frames / slots.length)) / fps
    const clip = { ...sheetClip(cue), still: calm }
    paintBattleClip(layers, clip, seconds + offset, warnings, reduceFlash)
  })
  const hits = memory.orbitHits.splice(0)
  const expired: BladeSighting[] = []
  for (const [uid, sighting] of memory.blades) {
    if (seen.has(uid)) continue
    memory.blades.delete(uid)
    if (sighting.variant === 'loiKiemTran-b' && ranFullCourse(sighting, frame)) expired.push(sighting)
  }
  if (expired.length) dive(frame, expired, hits)
}

// The burst strikes the living foe nearest the hero, so no other hit of that tick lies closer.
function dive(frame: EntityFrame, blades: readonly BladeSighting[], hits: readonly HitPoint[]): void {
  const { variant, radius } = blades[0]!
  const { hero } = frame.world
  const gap = ({ x, z }: GroundPoint) => Math.hypot(x - hero.x, z - hero.z)
  const [focus] = hits.toSorted((a, b) => gap(a) - gap(b))
  const delivery = skillDelivery('loiKiemTran', variant)
  if (!focus || delivery?.kind !== 'orbit') return
  const chest = chestAt(focus)
  const swords = frame.calm ? [] : blades.map((blade): Clip => {
    const at = lifted(blade)
    const travel = { x: chest.x - at.x, y: chest.y - at.y }
    const angle = Math.atan2(travel.y, travel.x)
    const cue = { sheet: 'thunder/loiKiemTran', at, radius: blade.radius, angle, lifeMs: DIVE_MS } as const
    return { ...sheetClip(cue), travel }
  })
  const delay = frame.calm ? 0 : DIVE_MS / 1000
  const bursts = burstClips('loiKiemTran', variant, chest, radius / delivery.bladeRadius, frame.calm)
  frame.play(asEffects([...swords, ...bursts.map((clip) => ({ ...clip, delay }))]))
}
