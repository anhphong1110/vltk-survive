import { TELEGRAPH_KINDS } from '../../contracts/combat.ts'
import type { WorldSnapshot } from '../../contracts/snapshot.ts'

export type WindupPose = 'a' | 'b'

const NEAR_BODY_SU = 20
const CONE = TELEGRAPH_KINDS.indexOf('cone')
const CIRCLE = TELEGRAPH_KINDS.indexOf('circle')
const lastPosesByFoe = new WeakMap<WorldSnapshot['enemies'], Map<number, WindupPose>>()

export function windupPose(world: Readonly<WorldSnapshot>, enemyIndex: number): WindupPose {
  return poseUnder(world, enemyIndex, warningOf(world, enemyIndex, true))
}

export function windupCell(world: Readonly<WorldSnapshot>, slot: number, hasTwoPoses: boolean): number {
  const warning = warningOf(world, slot, hasTwoPoses)
  const half = warning >= 0 && world.telegraphs.progress[warning]! < 0.5 ? 0 : 1
  return hasTwoPoses && poseUnder(world, slot, warning) === 'b' ? half + 2 : half
}

function warningOf(world: Readonly<WorldSnapshot>, slot: number, ownsAnyFacing: boolean): number {
  const { enemies, telegraphs, hostileKinds, effectKinds } = world
  const kind = hostileKinds[enemies.kindIndex[slot]!]
  let chosen = -1
  let chosenIsOwn = false
  for (let index = 0; index < telegraphs.count; index++) {
    if (effectKinds[telegraphs.kindIndex[index]!] !== kind) continue
    if (telegraphs.elementIndex[index] !== enemies.elementIndex[slot]) continue
    const isOwn = ownsAnyFacing || telegraphs.facingRadians[index] === enemies.facingRadians[slot]
    if (!isOwn && distanceTo(world, slot, index) > enemies.radius[slot]!) continue
    const later = chosen < 0 || telegraphs.progress[index]! > telegraphs.progress[chosen]!
    if ((isOwn && !chosenIsOwn) || (isOwn === chosenIsOwn && later)) {
      chosen = index
      chosenIsOwn = isOwn
    }
  }
  return chosen
}

function distanceTo({ enemies, telegraphs }: Readonly<WorldSnapshot>, slot: number, warning: number): number {
  return Math.hypot(telegraphs.x[warning]! - enemies.x[slot]!, telegraphs.z[warning]! - enemies.z[slot]!)
}

function isCloseStrike(world: Readonly<WorldSnapshot>, slot: number, warning: number): boolean {
  const shape = world.telegraphs.shapeIndex[warning]
  if (shape === CONE) return true
  return shape === CIRCLE && distanceTo(world, slot, warning) <= world.enemies.radius[slot]! + NEAR_BODY_SU
}

function poseUnder(world: Readonly<WorldSnapshot>, slot: number, warning: number): WindupPose {
  let poses = lastPosesByFoe.get(world.enemies)
  if (!poses) lastPosesByFoe.set(world.enemies, (poses = new Map()))
  const uid = world.enemies.uid[slot]!
  if (warning < 0) return poses.get(uid) ?? 'b'
  const pose = isCloseStrike(world, slot, warning) ? 'a' : 'b'
  poses.set(uid, pose)
  return pose
}
