import type { SheetName } from '../../../art/effects/vfxSheets.ts'
import { FIXED_DT_SECONDS } from '../../../contracts/constants.ts'
import type { SkillId } from '../../../contracts/skills.ts'
import type { WorldSnapshot } from '../../../contracts/snapshot.ts'
import { toStage, type GroundPoint } from '../../../shell/groundProjection.ts'
import type { BattleLayers } from '../../layers.ts'
import { paintBattleClip } from '../clips.ts'
import { asEffects } from '../effectTypes.ts'
import { paintSheetClip, sheetClip } from '../sheetClips.ts'
import type { SkillLook } from '../skillClips.ts'
import type { EntityFrame } from '../skillEntities.ts'
import type { FieldLook } from '../skillLooks.ts'
import type { FieldSighting, SkillMemory } from '../skillMemory.ts'
import { skillDelivery } from '../skillVfxCatalog.ts'

const FIRE_FIELD_SKILLS: ReadonlySet<string> = new Set<SkillId>(
  ['hoaVuManThien', 'xichViemXung', 'phuongHoangNietBan', 'cuuDuongLienHoa'])

const CROWDED_FIELDS = 12
const CROWDED_ALPHA = 0.6
const FADE_SECONDS = 0.12
const FADE_LIFE_SHARE = 1 / 4
const RAIN_RING_ALPHA = 0.78
const METEOR_FLIGHT_SECONDS = 0.2
const METEOR_START = { x: -25, y: -130 }
const METEOR_TURN = 2.39996323
const METEOR_SPREAD = [0, 0.7, 0.38, 0.82] as const
const FOCUSED_SPREAD = 0.12
const METEOR_RADIUS: Partial<Record<string, number>> = { 'hoaVuManThien-a': 21, 'hoaVuManThien-b': 24 }
const BASE_METEOR_RADIUS = 18
const LANDING_RADIUS = 22
const LANDING_MS = 180

const isFireField = ({ fields, effectKinds }: Readonly<WorldSnapshot>, slot: number): boolean =>
  !fields.hostile[slot] && FIRE_FIELD_SKILLS.has(effectKinds[fields.kindIndex[slot]!]!)

function fireSlots(world: Readonly<WorldSnapshot>): number[] {
  return Array.from({ length: world.fields.count }, (_, slot) => slot).filter((slot) => isFireField(world, slot))
}

// Two fields on one footprint share a ring, or their alpha would stack.
function ownsFootprint({ world }: EntityFrame, { uid, x, z, radius }: FieldSighting): boolean {
  const { fields } = world
  const owner = fireSlots(world)
    .find((slot) => fields.x[slot] === x && fields.z[slot] === z && fields.radius[slot] === radius)
  return owner === undefined || fields.uid[owner] === uid
}

function tailFade({ born, remainingRatio }: FieldSighting, { world }: EntityFrame): number {
  const elapsed = (world.tick - born) * FIXED_DT_SECONDS
  if (elapsed <= 0 || remainingRatio >= 1) return 1
  const total = elapsed / (1 - remainingRatio)
  return Math.min(1, (remainingRatio * total) / Math.min(FADE_SECONDS, total * FADE_LIFE_SHARE))
}

function footprint(layers: BattleLayers, frame: EntityFrame, sighting: FieldSighting, sheet: SheetName, alpha: number): void {
  const crowding = fireSlots(frame.world).length > CROWDED_FIELDS ? CROWDED_ALPHA : 1
  const clip = sheetClip({
    sheet,
    at: toStage(sighting.x, sighting.z),
    radius: sighting.radius,
    alpha: alpha * crowding * tailFade(sighting, frame),
    lifeMs: Infinity,
  })
  paintSheetClip(layers.playerFields, { ...clip, still: frame.calm }, frame.seconds, frame.reduceFlash)
}

const burningGround = (ringAlpha: number, scorchAlpha: number): FieldLook => ({
  draw(layers, frame, sighting) {
    if (!ownsFootprint(frame, sighting)) return
    footprint(layers, frame, sighting, 'fire/scorch', scorchAlpha)
    footprint(layers, frame, sighting, 'fire/ring', ringAlpha)
  },
})

function claimRainZone({ rainAims, rainZones }: SkillMemory, { uid, x, z }: FieldSighting): void {
  if (rainZones.has(uid)) return
  const aim = rainAims.findIndex((point) => Math.hypot(point.x - x, point.z - z) < 1)
  if (aim < 0) return
  rainAims.splice(aim, 1)
  rainZones.set(uid, 0)
}

function meteorTarget({ x, z, radius, variant }: FieldSighting, index: number): GroundPoint {
  const angle = METEOR_TURN * index
  const spread = variant === 'hoaVuManThien-b' ? FOCUSED_SPREAD : METEOR_SPREAD[index % METEOR_SPREAD.length]!
  return { x: x + Math.cos(angle) * radius * spread, z: z + Math.sin(angle) * radius * spread }
}

function meteorTicks({ variant }: FieldSighting): number {
  const delivery = skillDelivery('hoaVuManThien', variant)
  return delivery?.kind === 'zone' ? Math.round(delivery.tickSeconds / FIXED_DT_SECONDS) : Infinity
}

function landMeteors(frame: EntityFrame, sighting: FieldSighting, age: number): void {
  const { rainZones } = frame.memory
  const landed = rainZones.get(sighting.uid)!
  const due = Math.floor(age / meteorTicks(sighting))
  if (frame.calm || due <= landed) return
  rainZones.set(sighting.uid, due)
  frame.play(asEffects(Array.from({ length: due - landed }, (_, offset) => {
    const { x, z } = meteorTarget(sighting, landed + offset)
    return sheetClip({ sheet: 'fire/burst', at: toStage(x, z), radius: LANDING_RADIUS, lifeMs: LANDING_MS })
  })))
}

function drawMeteor(layers: BattleLayers, frame: EntityFrame, sighting: FieldSighting, age: number): void {
  const period = meteorTicks(sighting)
  const flight = Math.round(METEOR_FLIGHT_SECONDS / FIXED_DT_SECONDS)
  const index = Math.ceil(age / period) - 1
  const early = (index + 1) * period - age
  if (frame.calm || index < 0 || early >= flight) return
  const { x, z } = meteorTarget(sighting, index)
  const target = toStage(x, z)
  const clip = sheetClip({
    sheet: 'fire/hoaVuManThien',
    at: { x: target.x + (METEOR_START.x * early) / flight, y: target.y + (METEOR_START.y * early) / flight },
    radius: METEOR_RADIUS[sighting.variant ?? ''] ?? BASE_METEOR_RADIUS,
    lifeMs: Infinity,
  })
  paintBattleClip(layers, clip, frame.seconds, frame.warnings, frame.reduceFlash)
}

const scorched = burningGround(0.68, 0.72)

const rain: FieldLook = {
  draw(layers, frame, sighting) {
    claimRainZone(frame.memory, sighting)
    if (!frame.memory.rainZones.has(sighting.uid)) return scorched.draw(layers, frame, sighting)
    if (ownsFootprint(frame, sighting)) footprint(layers, frame, sighting, 'fire/ring', RAIN_RING_ALPHA)
    const age = frame.world.tick - sighting.born
    landMeteors(frame, sighting, age)
    drawMeteor(layers, frame, sighting, age)
  },
  expired(frame, sighting) {
    if (!frame.memory.rainZones.has(sighting.uid)) return
    // the zone leaves one tick before its last meteor is due
    landMeteors(frame, sighting, frame.world.tick - sighting.born + 1)
    frame.memory.rainZones.delete(sighting.uid)
  },
}

function overlapsEarlierPatch({ world }: EntityFrame, { uid, x, z, radius }: FieldSighting): boolean {
  const { fields, effectKinds } = world
  for (const slot of fireSlots(world)) {
    if (fields.uid[slot] === uid) return false
    if (effectKinds[fields.kindIndex[slot]!] !== 'cuuDuongLienHoa') continue
    if (Math.hypot(fields.x[slot]! - x, fields.z[slot]! - z) < fields.radius[slot]! + radius) return true
  }
  return false
}

const lotusPatch: FieldLook = {
  draw(layers, frame, sighting) {
    if (!ownsFootprint(frame, sighting)) return
    footprint(layers, frame, sighting, 'fire/ring', overlapsEarlierPatch(frame, sighting) ? 0.35 : 0.68)
  },
}

export const LIET_HOA_FIELDS: Partial<Record<SkillId, FieldLook>> = {
  hoaVuManThien: rain,
  xichViemXung: burningGround(0.44, 0.55),
  phuongHoangNietBan: scorched,
  cuuDuongLienHoa: lotusPatch,
}

export const FIELD_SKILL_LOOKS: Partial<Record<SkillId, SkillLook>> = {
  hoaVuManThien: {
    landed({ x, z }, _record, { memory }) {
      memory.rainAims.push({ x, z })
      return []
    },
  },
}
