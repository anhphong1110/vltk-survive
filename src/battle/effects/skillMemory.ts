import type { SimEvent } from '../../contracts/simEvents.ts'
import type { SkillId, SkillVariantId } from '../../contracts/skills.ts'
import type { HeroBuild } from '../../shell/battleRenderer.ts'
import type { GroundPoint } from '../../shell/groundProjection.ts'

export interface CastRecord {
  variant: SkillVariantId | null
  radiusScale: number
  facing: number
  halfAngle: number
  range: number
  tick: number
  beat: number
}

export interface TickPoints {
  tick: number
  points: GroundPoint[]
}

export interface ChainTrail {
  tick: number
  x: number
  z: number
  hops: number
  struck: Set<number>
}

export interface FieldSighting {
  skillId: SkillId
  variant: SkillVariantId | null
  x: number
  z: number
  radius: number
  remainingRatio: number
}

export interface BladeSighting {
  variant: SkillVariantId | null
  x: number
  z: number
  radius: number
  born: number
}

export interface SkillMemory {
  casts: Map<SkillId, CastRecord>
  buffScales: Map<SkillId, number>
  beatTicks: Map<string, number>
  chain: ChainTrail
  deaths: TickPoints
  bolts: TickPoints
  elites: Set<number>
  fields: Map<number, FieldSighting>
  blades: Map<number, BladeSighting>
  orbitHits: GroundPoint[]
}

export const createSkillMemory = (): SkillMemory => ({
  casts: new Map(),
  buffScales: new Map(),
  beatTicks: new Map(),
  chain: { tick: -1, x: 0, z: 0, hops: 0, struck: new Set() },
  deaths: { tick: -1, points: [] },
  bolts: { tick: -1, points: [] },
  elites: new Set(),
  fields: new Map(),
  blades: new Map(),
  orbitHits: [],
})

export function variantOf(build: HeroBuild, skillId: SkillId): SkillVariantId | null {
  return build.activeSkills.find((learned) => learned.skillId === skillId)?.variantId ?? null
}

export function recordOf(memory: SkillMemory, build: HeroBuild, skillId: SkillId): CastRecord {
  let record = memory.casts.get(skillId)
  if (!record) {
    record = { variant: variantOf(build, skillId), radiusScale: 1, facing: 0, halfAngle: 0, range: 0, tick: -1, beat: 0 }
    memory.casts.set(skillId, record)
  }
  return record
}

export function recordCast(
  memory: SkillMemory,
  build: HeroBuild,
  event: Extract<SimEvent, { type: 'skillPhaseStarted' }>,
  tick: number,
): void {
  const { skillId, radiusScale, facingRadians: facing, coneHalfAngleRadians: halfAngle, range } = event
  const variant = variantOf(build, skillId)
  memory.casts.set(skillId, { variant, radiusScale, facing, halfAngle, range, tick, beat: 0 })
}

export function firstThisTick(memory: SkillMemory, key: string, tick: number): boolean {
  if (memory.beatTicks.get(key) === tick) return false
  memory.beatTicks.set(key, tick)
  return true
}

export function rememberAt(record: TickPoints, tick: number, point: GroundPoint): void {
  if (record.tick !== tick) record.points = []
  record.tick = tick
  record.points.push({ x: point.x, z: point.z })
}

export const pointsAt = (record: TickPoints, tick: number): readonly GroundPoint[] =>
  record.tick === tick ? record.points : []
