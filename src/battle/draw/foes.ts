import { groupOf } from '../../art/artGroups.ts'
import {
  FOE_FPS, foeFrame, hasTwoWindups, paintFoe, unloadedFoeFrame, type FoeLook, type FoeMotion,
} from '../../art/figures/foes.ts'
import { foeArt } from '../../art/manifest.ts'
import { SCARF_COLORS, tintOf } from '../../art/palette.ts'
import type { Point } from '../../art/point.ts'
import { ELEMENTS } from '../../contracts/elements.ts'
import type { HostileKindId } from '../../contracts/enemies.ts'
import { ENTITY_FLAGS, type WorldSnapshot } from '../../contracts/snapshot.ts'
import { ZONE12_ENEMIES } from '../../data/enemies/zone12.ts'
import { ZONE34_ENEMIES } from '../../data/enemies/zone34.ts'
import type { Painter } from '../layers.ts'
import type { ArtLoader } from '../phaser/artLoader.ts'
import { STILL_SU } from './interpolate.ts'
import { windupCell } from './windupPose.ts'

const HIT_LEAN = (14 * Math.PI) / 180
const SPLIT_SCALE = 0.75
const SPLIT_BELOW_BASE_RADIUS = 0.9
const RUN_PHASE_PER_UID = 1.7
const SCARF_TINTS = ELEMENTS.map((element) => tintOf(SCARF_COLORS[element]))
const BASE_RADII: ReadonlyMap<string, number> = new Map(
  [...ZONE12_ENEMIES, ...ZONE34_ENEMIES].map(({ id, radius }) => [id, radius]),
)

const look: FoeLook = { scarf: 0, height: 0, flip: false, angle: 0 }

export function foeMotion(flags: number, movedSu: number): FoeMotion {
  if (flags & ENTITY_FLAGS.stunned) return 'idle'
  if (flags & ENTITY_FLAGS.windup) return 'windup'
  if (flags & ENTITY_FLAGS.recentlyHit) return 'hit'
  return movedSu > STILL_SU ? 'run' : 'idle'
}

export function foeHeightSu(world: Readonly<WorldSnapshot>, slot: number): number {
  const kind = kindOf(world, slot)
  const { heightSu } = foeArt(kind, ELEMENTS[world.enemies.elementIndex[slot]!]!)
  const baseRadius = BASE_RADII.get(kind) ?? 0
  const split = world.enemies.radius[slot]! < baseRadius * SPLIT_BELOW_BASE_RADIUS
  return split ? heightSu * SPLIT_SCALE : heightSu
}

export function drawFoe(
  painter: Painter,
  world: Readonly<WorldSnapshot>,
  slot: number,
  feet: Point,
  nowMs: number,
  art: Pick<ArtLoader, 'has'>,
): void {
  const { enemies } = world
  const elementIndex = enemies.elementIndex[slot]!
  const movedSu = Math.hypot(enemies.x[slot]! - enemies.previousX[slot]!, enemies.z[slot]! - enemies.previousZ[slot]!)
  const motion = foeMotion(enemies.flags[slot]!, movedSu)
  const { figure } = foeArt(kindOf(world, slot), ELEMENTS[elementIndex]!)
  const stride =
    motion === 'run' ? Math.floor((nowMs / 1000) * FOE_FPS + enemies.uid[slot]! * RUN_PHASE_PER_UID) : 0
  const windup = motion === 'windup' ? windupCell(world, slot, hasTwoWindups(figure)) : 0
  let pose = foeFrame(figure, motion, stride, windup)
  if (!art.has(groupOf(pose.sheet))) pose = unloadedFoeFrame(figure, motion, stride, windup)
  look.scarf = SCARF_TINTS[elementIndex]!
  look.height = foeHeightSu(world, slot)
  look.flip = Math.cos(enemies.facingRadians[slot]!) < 0
  const lean = motion === 'hit' ? HIT_LEAN : 0
  look.angle = look.flip ? lean : -lean
  paintFoe(painter, pose, feet, look)
}

function kindOf(world: Readonly<WorldSnapshot>, slot: number): HostileKindId {
  return world.hostileKinds[world.enemies.kindIndex[slot]!]!
}
