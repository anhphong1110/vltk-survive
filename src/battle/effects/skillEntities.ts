import { ELEMENT_COLORS } from '../../art/palette.ts'
import type { SkillId } from '../../contracts/skills.ts'
import type { WorldSnapshot } from '../../contracts/snapshot.ts'
import type { HeroBuild } from '../../shell/battleRenderer.ts'
import { toStage } from '../../shell/groundProjection.ts'
import { interpolate } from '../draw/interpolate.ts'
import { shapePatches, type Bounds } from '../geometry/telegraphShape.ts'
import type { BattleLayers } from '../layers.ts'
import type { BattleEffect, GroundArea } from './effectTypes.ts'
import { BLADE_LOOKS, FIELD_LOOKS, FRAME_LOOKS, SHOT_LOOKS, type BladeLook } from './skillLooks.ts'
import { recordOf, type BladeSighting, type FieldSighting, type SkillMemory } from './skillMemory.ts'
import { SKILL_VFX_SPECS } from './skillVfxCatalog.ts'

const RIM_WIDTH_SU = 2
const RIM_ALPHA = 0.85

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
  drawShotArt(layers, frame, drawn)
  for (const draw of Object.values(FRAME_LOOKS)) draw(layers, frame)
  return drawn
}

function drawShotArt(layers: BattleLayers, frame: EntityFrame, drawn: Set<number>): void {
  const { projectiles, effectKinds } = frame.world
  for (let slot = 0; slot < projectiles.count; slot++) {
    if (projectiles.hostile[slot] || projectiles.passive[slot]) continue
    const look = SHOT_LOOKS[effectKinds[projectiles.kindIndex[slot]!] as SkillId]
    if (!look) continue
    drawn.add(projectiles.uid[slot]!)
    look.draw(layers, frame, slot)
  }
}

function drawFieldArt(layers: BattleLayers, frame: EntityFrame, drawn: Set<number>): void {
  const { world, build, memory } = frame
  const { fields } = world
  const seen = new Set<number>()
  memory.elites.clear()
  for (let slot = 0; slot < fields.count; slot++) {
    const skillId = world.effectKinds[fields.kindIndex[slot]!] as SkillId
    const look = FIELD_LOOKS[skillId]
    if (fields.hostile[slot] || !look) continue
    const uid = fields.uid[slot]!
    const known = memory.fields.get(uid)
    const sighting: FieldSighting = {
      uid,
      born: known?.born ?? world.tick,
      skillId,
      variant: known?.variant ?? recordOf(memory, build, skillId).variant,
      x: fields.x[slot]!,
      z: fields.z[slot]!,
      radius: fields.radius[slot]!,
      remainingRatio: fields.remainingRatio[slot]!,
    }
    memory.fields.set(uid, sighting)
    seen.add(uid)
    drawn.add(fieldKey(uid))
    look.draw(layers, frame, sighting)
    if (frame.calm) drawRim(layers, sighting, ELEMENT_COLORS[SKILL_VFX_SPECS[skillId].element])
  }
  for (const [uid, sighting] of memory.fields) {
    if (seen.has(uid)) continue
    memory.fields.delete(uid)
    FIELD_LOOKS[sighting.skillId]?.expired?.(frame, sighting)
  }
}

function drawRim(layers: BattleLayers, { x, z, radius }: GroundArea, color: number): void {
  const patches = shapePatches({ kind: 'circle', x, z, facing: 0, extentA: radius, extentB: 0 })
  for (const patch of patches) {
    layers.playerFields.outline(patch.map((point) => toStage(point.x, point.z)), RIM_WIDTH_SU, color, RIM_ALPHA)
  }
}

function drawBladeArt(layers: BattleLayers, frame: EntityFrame, drawn: Set<number>): void {
  const looks = Object.entries(BLADE_LOOKS) as [SkillId, BladeLook][]
  const seen = new Set<number>()
  for (const [skillId, look] of looks) {
    const slots = bladeSlots(frame.world, skillId)
    for (const slot of slots) {
      const uid = sightBlade(frame, skillId, slot)
      seen.add(uid)
      drawn.add(uid)
    }
    look.draw(layers, frame, slots)
  }
  const ended = forgetUnseen(frame.memory, seen)
  for (const [skillId, look] of looks) look.ended?.(frame, ended.filter((blade) => blade.skillId === skillId))
}

function bladeSlots({ projectiles, effectKinds }: Readonly<WorldSnapshot>, skillId: SkillId): number[] {
  const slots: number[] = []
  for (let slot = 0; slot < projectiles.count; slot++) {
    if (projectiles.hostile[slot] || !projectiles.passive[slot] || projectiles.radius[slot] === 0) continue
    if (effectKinds[projectiles.kindIndex[slot]!] === skillId) slots.push(slot)
  }
  return slots.sort((a, b) => projectiles.uid[a]! - projectiles.uid[b]!)
}

function sightBlade({ world, build, memory, alpha }: EntityFrame, skillId: SkillId, slot: number): number {
  const { projectiles } = world
  const uid = projectiles.uid[slot]!
  const known = memory.blades.get(uid)
  memory.blades.set(uid, {
    skillId,
    variant: known?.variant ?? recordOf(memory, build, skillId).variant,
    x: interpolate(projectiles.previousX[slot]!, projectiles.x[slot]!, alpha),
    z: interpolate(projectiles.previousZ[slot]!, projectiles.z[slot]!, alpha),
    radius: projectiles.radius[slot]!,
    born: known?.born ?? world.tick,
  })
  return uid
}

function forgetUnseen({ blades }: SkillMemory, seen: ReadonlySet<number>): BladeSighting[] {
  const ended: BladeSighting[] = []
  for (const [uid, sighting] of blades) {
    if (seen.has(uid)) continue
    blades.delete(uid)
    ended.push(sighting)
  }
  return ended
}
