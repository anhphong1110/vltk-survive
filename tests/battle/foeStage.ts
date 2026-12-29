import { heroArt } from '../../src/art/figures/heroArt.ts'
import type { Pose } from '../../src/art/figures/hero.ts'
import type { ArtGroup } from '../../src/art/artGroups.ts'
import { drawFigures } from '../../src/battle/draw/figures.ts'
import { TELEGRAPH_KINDS, type TelegraphKind } from '../../src/contracts/combat.ts'
import { ELEMENTS, type ElementId } from '../../src/contracts/elements.ts'
import type { HostileKindId } from '../../src/contracts/enemies.ts'
import { createWorldSnapshot, ENTITY_FLAGS, type WorldSnapshot } from '../../src/contracts/snapshot.ts'
import { recordLayers, type Drawn } from './recorder.ts'

export const IDLE: Pose = { aim: 2, step: null, motion: 'idle', seconds: 0, tier: 0 }
export const ALL_LOADED = { has: () => true }
export const ONLY_COMMON = { has: (group: ArtGroup) => group === 'common' }

export interface Foe {
  kind: HostileKindId
  element?: ElementId
  x?: number
  z?: number
  movedX?: number
  facing?: number
  flags?: number
  radius?: number
  uid?: number
}

export interface Warning {
  kind: HostileKindId
  element?: ElementId
  shape?: TelegraphKind
  x?: number
  z?: number
  facing?: number
  progress?: number
}

export function foeWorld(foes: readonly Foe[], warnings: readonly Warning[] = []): WorldSnapshot {
  const world = createWorldSnapshot()
  const kinds = [...new Set([...foes, ...warnings].map(({ kind }) => kind))]
  world.hostileKinds = kinds
  world.effectKinds = kinds
  world.hero.x = -500
  const { enemies, telegraphs } = world
  enemies.count = foes.length
  foes.forEach(({ kind, element = 'kim', x = 0, z = 0, movedX = 0, ...foe }, slot) => {
    enemies.uid[slot] = foe.uid ?? slot + 1
    enemies.x[slot] = x
    enemies.z[slot] = enemies.previousZ[slot] = z
    enemies.previousX[slot] = x - movedX
    enemies.facingRadians[slot] = foe.facing ?? 0
    enemies.flags[slot] = foe.flags ?? ENTITY_FLAGS.windup
    enemies.kindIndex[slot] = kinds.indexOf(kind)
    enemies.elementIndex[slot] = ELEMENTS.indexOf(element)
    enemies.radius[slot] = foe.radius ?? 16
  })
  telegraphs.count = warnings.length
  warnings.forEach(({ kind, element = 'kim', shape = 'circle', x = 0, z = 0, ...warning }, slot) => {
    telegraphs.uid[slot] = slot + 1
    telegraphs.kindIndex[slot] = kinds.indexOf(kind)
    telegraphs.elementIndex[slot] = ELEMENTS.indexOf(element)
    telegraphs.shapeIndex[slot] = TELEGRAPH_KINDS.indexOf(shape)
    telegraphs.x[slot] = x
    telegraphs.z[slot] = z
    telegraphs.facingRadians[slot] = warning.facing ?? 0
    telegraphs.progress[slot] = warning.progress ?? 0
    telegraphs.extentA[slot] = 100
  })
  return world
}

export type Sprite = Extract<Drawn, { kind: 'sprite' }>

export function foeSprites(world: WorldSnapshot, art: { has(group: ArtGroup): boolean } = ALL_LOADED, nowMs = 0) {
  const recorded = recordLayers()
  drawFigures(recorded.layers, world, { art: heroArt('huyenLoi'), pose: IDLE }, 1, nowMs, art)
  return recorded.drawn('figures')
    .filter((item): item is Sprite => item.kind === 'sprite' && typeof item.frame === 'number')
}

export function foeBodies(world: WorldSnapshot, art?: { has(group: ArtGroup): boolean }, nowMs = 0) {
  return foeSprites(world, art, nowMs).filter((_, index) => index % 2 === 0)
}
