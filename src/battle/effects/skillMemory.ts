import type { SimEvent } from '../../contracts/simEvents.ts'
import type { SkillId, SkillVariantId } from '../../contracts/skills.ts'
import type { HeroBuild } from '../../shell/battleRenderer.ts'
import type { GroundPoint } from '../../shell/groundProjection.ts'
import { createFoeSightings, type FoeSightings } from '../draw/foeSightings.ts'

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

export type HitPoint = GroundPoint & { heightSu?: number | undefined }

export interface ChainTrail {
  tick: number
  x: number
  z: number
  heightSu?: number | undefined
  hops: number
  struck: Set<number>
}

export interface FieldSighting {
  uid: number
  born: number
  skillId: SkillId
  variant: SkillVariantId | null
  x: number
  z: number
  radius: number
  remainingRatio: number
}

export interface BladeSighting {
  skillId: SkillId
  variant: SkillVariantId | null
  x: number
  z: number
  radius: number
  born: number
}

export interface FrostPatch {
  x: number
  z: number
  born: number
}

export interface SkillMemory {
  casts: Map<SkillId, CastRecord>
  buffScales: Map<SkillId, number>
  beatTick: number
  beatTicks: Set<string>
  lastImpactRadius: number
  echoing: boolean
  trail: FrostPatch[]
  bleeding: Map<number, number>
  chain: ChainTrail
  deaths: TickPoints
  bolts: TickPoints
  elites: Set<number>
  fields: Map<number, FieldSighting>
  blades: Map<number, BladeSighting>
  orbitHits: HitPoint[]
  foes: FoeSightings
  rainAims: GroundPoint[]
  // meteors already landed, per rain zone
  rainZones: Map<number, number>
  burnStacks: Map<number, { stacks: number; until: number }>
}

export const createSkillMemory = (foes: FoeSightings = createFoeSightings()): SkillMemory => ({
  foes,
  casts: new Map(),
  buffScales: new Map(),
  beatTick: -1,
  beatTicks: new Set(),
  lastImpactRadius: 0,
  echoing: false,
  trail: [],
  bleeding: new Map(),
  chain: { tick: -1, x: 0, z: 0, hops: 0, struck: new Set() },
  deaths: { tick: -1, points: [] },
  bolts: { tick: -1, points: [] },
  elites: new Set(),
  fields: new Map(),
  blades: new Map(),
  orbitHits: [],
  rainAims: [],
  rainZones: new Map(),
  burnStacks: new Map(),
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

export const markedThisTick = (memory: SkillMemory, key: string, tick: number): boolean =>
  memory.beatTick === tick && memory.beatTicks.has(key)

export function markThisTick(memory: SkillMemory, key: string, tick: number): void {
  if (memory.beatTick !== tick) memory.beatTicks.clear()
  memory.beatTick = tick
  memory.beatTicks.add(key)
}

export function firstThisTick(memory: SkillMemory, key: string, tick: number): boolean {
  if (markedThisTick(memory, key, tick)) return false
  markThisTick(memory, key, tick)
  return true
}

export function rememberAt(record: TickPoints, tick: number, point: GroundPoint): void {
  if (record.tick !== tick) record.points = []
  record.tick = tick
  record.points.push({ x: point.x, z: point.z })
}

export const pointsAt = (record: TickPoints, tick: number): readonly GroundPoint[] =>
  record.tick === tick ? record.points : []
