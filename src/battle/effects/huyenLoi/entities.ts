import { flashAlpha } from '../../../art/effects/painter.ts'
import { VFX_SHEETS } from '../../../art/effects/vfxSheets.ts'
import type { Point } from '../../../art/point.ts'
import { FIXED_DT_SECONDS } from '../../../contracts/constants.ts'
import { ENTITY_FLAGS } from '../../../contracts/snapshot.ts'
import { stageAngleOfGround, toStage, type GroundPoint } from '../../../shell/groundProjection.ts'
import { interpolate } from '../../draw/interpolate.ts'
import type { BattleLayers } from '../../layers.ts'
import { groundClip, paintBattleClip, type Clip } from '../clips.ts'
import { asEffects, type GroundArea } from '../effectTypes.ts'
import { paintSheetClip, sheetClip } from '../sheetClips.ts'
import { burstClips, burstExpired, chestAt } from '../skillClips.ts'
import type { EntityFrame } from '../skillEntities.ts'
import type { BladeLook, FieldLook } from '../skillLooks.ts'
import type { BladeSighting, HitPoint } from '../skillMemory.ts'
import { skillDelivery, skillDurationScale } from '../skillVfxCatalog.ts'

const ARRAY_FPS = 14
const ARRAY_ALPHA = 0.77
const NET_ALPHA = 0.84
const BLADE_LIFT = 28
const DIVE_MS = 120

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

function rememberStrong({ world: { enemies }, memory }: EntityFrame): void {
  for (let slot = 0; slot < enemies.count; slot++) {
    if (enemies.flags[slot]! & (ENTITY_FLAGS.elite | ENTITY_FLAGS.boss)) memory.elites.add(enemies.uid[slot]!)
  }
}

function lifted({ x, z }: GroundPoint): Point {
  const stage = toStage(x, z)
  return { x: stage.x, y: stage.y - BLADE_LIFT }
}

function drawSwords(layers: BattleLayers, frame: EntityFrame, slots: readonly number[]): void {
  const { world, memory, alpha, seconds, warnings, calm, reduceFlash } = frame
  const { projectiles, hero } = world
  const heroX = interpolate(hero.previousX, hero.x, alpha)
  const heroZ = interpolate(hero.previousZ, hero.z, alpha)
  const { frames, fps } = VFX_SHEETS['thunder/loiKiemTran']
  slots.forEach((slot, rank) => {
    const { x, z, radius } = memory.blades.get(projectiles.uid[slot]!)!
    const angle = stageAngleOfGround(Math.atan2(z - heroZ, x - heroX) + Math.PI / 2)
    const cue = { sheet: 'thunder/loiKiemTran', at: lifted({ x, z }), radius, angle, lifeMs: Infinity } as const
    const offset = (rank * (frames / slots.length)) / fps
    const clip = { ...sheetClip(cue), still: calm }
    paintBattleClip(layers, clip, seconds + offset, warnings, reduceFlash)
  })
}

function ranFullCourse({ variant, born }: BladeSighting, { world, build }: EntityFrame): boolean {
  const delivery = skillDelivery('loiKiemTran', variant)
  if (delivery?.kind !== 'orbit') return false
  const seconds = delivery.durationSeconds * skillDurationScale('loiKiemTran', variant, build.manualIds)
  return (world.tick - born) * FIXED_DT_SECONDS >= seconds - delivery.tickSeconds / 2
}

function diveExpired(frame: EntityFrame, sightings: readonly BladeSighting[]): void {
  const hits = frame.memory.orbitHits.splice(0)
  const expired = sightings.filter(
    (sighting) => sighting.variant === 'loiKiemTran-b' && ranFullCourse(sighting, frame),
  )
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

export const HUYEN_LOI_FIELDS = {
  tranPhu: { draw: drawArray, expired: burstExpired },
  thienLoiVong: {
    draw: (layers, frame, sighting) => {
      drawNet(layers, frame, sighting)
      rememberStrong(frame)
    },
    expired: burstExpired,
  },
} satisfies Record<string, FieldLook>

export const HUYEN_LOI_BLADES = {
  loiKiemTran: { draw: drawSwords, ended: diveExpired },
} satisfies Record<string, BladeLook>
