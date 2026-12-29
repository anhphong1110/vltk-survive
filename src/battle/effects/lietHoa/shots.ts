import { VFX_SHEETS, type SheetName } from '../../../art/effects/vfxSheets.ts'
import type { Point } from '../../../art/point.ts'
import { stageAngleOfGround, toStage, type GroundPoint } from '../../../shell/groundProjection.ts'
import { interpolate } from '../../draw/interpolate.ts'
import type { BattleLayers } from '../../layers.ts'
import { paintBattleClip } from '../clips.ts'
import { paintSheetClip, sheetClip, type SheetCue, type SheetClip } from '../sheetClips.ts'
import type { EntityFrame } from '../skillEntities.ts'
import type { BladeLook, ShotLook } from '../skillLooks.ts'
import type { SkillId } from '../../../contracts/skills.ts'

const ARROW_LIFT = 42
const DAGGER_LIFT = 42
const CLONE_LIFT = 40
const BLOOM_LIFT = 28
const HOVER_TURN_SECONDS = 0.3

const lifted = ({ x, z }: GroundPoint, lift: number): Point => {
  const stage = toStage(x, z)
  return { x: stage.x, y: stage.y - lift }
}

const inFlight = (cue: Omit<SheetCue, 'lifeMs'>, { calm }: EntityFrame): SheetClip =>
  ({ ...sheetClip({ ...cue, lifeMs: Infinity }), still: calm })

const staggered = (sheet: SheetName, frames: number) => (frames % VFX_SHEETS[sheet].frames) / VFX_SHEETS[sheet].fps

function flightAngle({ world: { projectiles } }: EntityFrame, slot: number): number {
  const dx = projectiles.x[slot]! - projectiles.previousX[slot]!
  const dz = projectiles.z[slot]! - projectiles.previousZ[slot]!
  return stageAngleOfGround(dx || dz ? Math.atan2(dz, dx) : projectiles.facingRadians[slot]!)
}

function shot(layers: BattleLayers, frame: EntityFrame, slot: number, sheet: SheetName, lift: number): void {
  const { projectiles } = frame.world
  const x = interpolate(projectiles.previousX[slot]!, projectiles.x[slot]!, frame.alpha)
  const z = interpolate(projectiles.previousZ[slot]!, projectiles.z[slot]!, frame.alpha)
  const cue = {
    sheet,
    at: lifted({ x, z }, lift),
    radius: projectiles.radius[slot]!,
    angle: stageAngleOfGround(projectiles.facingRadians[slot]!),
  }
  const age = frame.seconds + staggered(sheet, projectiles.uid[slot]!)
  paintSheetClip(layers.projectiles, inFlight(cue, frame), age, frame.reduceFlash)
}

export const LIET_HOA_SHOTS: Partial<Record<SkillId, ShotLook>> = {
  hoaTienLienChau: {
    draw: (layers, frame, slot) => shot(layers, frame, slot, 'fire/hoaTienLienChau', ARROW_LIFT),
  },
  cuuDuongLienHoa: {
    draw: (layers, frame, slot) => shot(layers, frame, slot, 'fire/cuuDuongLienHoa', BLOOM_LIFT),
  },
}

type BladeCue = (frame: EntityFrame, slot: number, rank: number, count: number) =>
  Partial<SheetCue> & { sheet: SheetName; lift: number; offset?: number }

const blade = (cueOf: BladeCue): BladeLook => ({
  draw(layers, frame, slots) {
    const { world, memory, seconds, warnings, reduceFlash } = frame
    slots.forEach((slot, rank) => {
      const sighting = memory.blades.get(world.projectiles.uid[slot]!)!
      const { lift, offset = 0, ...cue } = cueOf(frame, slot, rank, slots.length)
      const clip = inFlight({ ...cue, at: lifted(sighting, lift), radius: sighting.radius }, frame)
      paintBattleClip(layers, clip, seconds + offset, warnings, reduceFlash)
    })
  },
})

const dagger: BladeCue = (frame, slot) => {
  const { projectiles } = frame.world
  const hovering =
    projectiles.x[slot] === projectiles.previousX[slot] && projectiles.z[slot] === projectiles.previousZ[slot]
  const spin = hovering && !frame.calm ? (2 * Math.PI * frame.seconds) / HOVER_TURN_SECONDS : 0
  return { sheet: 'fire/phiDaoHoiToan', lift: DAGGER_LIFT, angle: flightAngle(frame, slot) + spin }
}

const clone: BladeCue = (frame, slot) =>
  ({ sheet: 'fire/xichViemXung', lift: CLONE_LIFT, angle: flightAngle(frame, slot) })

const bloom: BladeCue = (_frame, _slot, rank, count) => {
  const sheet = 'fire/cuuDuongLienHoa'
  return { sheet, lift: BLOOM_LIFT, offset: staggered(sheet, Math.floor((VFX_SHEETS[sheet].frames * rank) / count)) }
}

export const LIET_HOA_BLADES: Partial<Record<SkillId, BladeLook>> = {
  phiDaoHoiToan: blade(dagger),
  xichViemXung: blade(clone),
  cuuDuongLienHoa: blade(bloom),
}
