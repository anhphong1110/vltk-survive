import type { SheetName } from '../../../art/effects/vfxSheets.ts'
import { FIXED_DT_SECONDS } from '../../../contracts/constants.ts'
import type { SkillId } from '../../../contracts/skills.ts'
import type { WorldSnapshot } from '../../../contracts/snapshot.ts'
import { toStage, type GroundPoint } from '../../../shell/groundProjection.ts'
import type { BattleLayers } from '../../layers.ts'
import { paintBattleClip } from '../clips.ts'
import { asEffects, type EffectContext } from '../effectTypes.ts'
import { paintSheetClip, sheetClip } from '../sheetClips.ts'
import type { SkillLook } from '../skillClips.ts'
import type { EntityFrame } from '../skillEntities.ts'
import type { FieldLook } from '../skillLooks.ts'
import type { FieldSighting, RainZone } from '../skillMemory.ts'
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
const SAME_PLACE_SU = 1

const isFireField = ({ fields, effectKinds }: Readonly<WorldSnapshot>, slot: number): boolean =>
  !fields.hostile[slot] && FIRE_FIELD_SKILLS.has(effectKinds[fields.kindIndex[slot]!]!)

function fireSlots(world: Readonly<WorldSnapshot>): number[] {
  return Array.from({ length: world.fields.count }, (_, slot) => slot).filter((slot) => isFireField(world, slot))
}

type SlotFilter = (slot: number) => boolean

type PlaceMatch = (world: Readonly<WorldSnapshot>, slot: number, sighting: FieldSighting) => boolean

const sharesFootprint: PlaceMatch = ({ fields }, slot, { x, z, radius }) =>
  fields.x[slot] === x && fields.z[slot] === z && fields.radius[slot] === radius

const isLotusPatch = ({ fields, effectKinds }: Readonly<WorldSnapshot>, slot: number): boolean =>
  effectKinds[fields.kindIndex[slot]!] === 'cuuDuongLienHoa'

const sharesLotusPlace: PlaceMatch = (world, slot, sighting) =>
  sharesFootprint(world, slot, sighting) || (isLotusPatch(world, slot) &&
    world.fields.radius[slot] === sighting.radius &&
    Math.hypot(world.fields.x[slot]! - sighting.x, world.fields.z[slot]! - sighting.z) < SAME_PLACE_SU)

// Two fields on one footprint share each sheet, or its alpha would stack; the freshest one paints it.
function ownsFootprint(
  { world }: EntityFrame,
  sighting: FieldSighting,
  painters: SlotFilter = () => true,
  isSamePlace: PlaceMatch = sharesFootprint,
): boolean {
  const { fields } = world
  const [owner] = fireSlots(world)
    .filter((slot) => painters(slot) && isSamePlace(world, slot, sighting))
    .sort((first, second) => fields.remainingRatio[second]! - fields.remainingRatio[first]!)
  return owner === undefined || fields.uid[owner] === sighting.uid
}

// Rain zones and lotus patches have no scorch, so they must not take it from a burning twin.
const paintsScorch = ({ world, memory }: EntityFrame): SlotFilter => (slot) =>
  !isLotusPatch(world, slot) && !memory.rainZones.has(world.fields.uid[slot]!)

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
    if (ownsFootprint(frame, sighting, paintsScorch(frame))) {
      footprint(layers, frame, sighting, 'fire/scorch', scorchAlpha)
    }
    if (ownsFootprint(frame, sighting)) footprint(layers, frame, sighting, 'fire/ring', ringAlpha)
  },
})

// A leftover ground-fire patch can share the aim, but the rain just cast has the most life left.
function claimRain(aim: GroundPoint, { world, memory }: EffectContext): void {
  const { fields, effectKinds } = world
  const [rainSlot] = fireSlots(world)
    .filter((slot) => effectKinds[fields.kindIndex[slot]!] === 'hoaVuManThien' &&
      !memory.rainZones.has(fields.uid[slot]!) &&
      Math.hypot(fields.x[slot]! - aim.x, fields.z[slot]! - aim.z) < SAME_PLACE_SU)
    .sort((first, second) => fields.remainingRatio[second]! - fields.remainingRatio[first]!)
  if (rainSlot !== undefined) memory.rainZones.set(fields.uid[rainSlot]!, { born: world.tick, meteors: 0, landed: 0 })
}

function meteorTarget({ x, z, radius, variant }: FieldSighting, index: number): GroundPoint {
  const angle = METEOR_TURN * index
  const spread = variant === 'hoaVuManThien-b' ? FOCUSED_SPREAD : METEOR_SPREAD[index % METEOR_SPREAD.length]!
  return { x: x + Math.cos(angle) * radius * spread, z: z + Math.sin(angle) * radius * spread }
}

function meteorPeriod({ variant }: FieldSighting): number {
  const delivery = skillDelivery('hoaVuManThien', variant)
  return delivery?.kind === 'zone' ? Math.round(delivery.tickSeconds / FIXED_DT_SECONDS) : Infinity
}

function meteorsOverLife({ remainingRatio }: FieldSighting, age: number, period: number): number {
  const lifeTicks = (age + 1) / (1 - remainingRatio)
  return Math.floor((lifeTicks - 1) / period + 1e-3) + 1
}

function landMeteors(frame: EntityFrame, sighting: FieldSighting, zone: RainZone): void {
  const age = frame.world.tick - zone.born
  const due = Math.min(zone.meteors, Math.floor(age / meteorPeriod(sighting)) + 1)
  if (frame.calm || due <= zone.landed) return
  const first = zone.landed
  zone.landed = due
  frame.play(asEffects(Array.from({ length: due - first }, (_, offset) => {
    const { x, z } = meteorTarget(sighting, first + offset)
    return sheetClip({ sheet: 'fire/burst', at: toStage(x, z), radius: LANDING_RADIUS, lifeMs: LANDING_MS })
  })))
}

function drawMeteor(layers: BattleLayers, frame: EntityFrame, sighting: FieldSighting, zone: RainZone): void {
  const age = frame.world.tick - zone.born
  const period = meteorPeriod(sighting)
  const flight = Math.round(METEOR_FLIGHT_SECONDS / FIXED_DT_SECONDS)
  const index = Math.ceil(age / period)
  const early = index * period - age
  if (frame.calm || index >= zone.meteors || early >= flight) return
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
    const zone = frame.memory.rainZones.get(sighting.uid)
    if (!zone) return scorched.draw(layers, frame, sighting)
    if (ownsFootprint(frame, sighting)) footprint(layers, frame, sighting, 'fire/ring', RAIN_RING_ALPHA)
    zone.meteors = meteorsOverLife(sighting, frame.world.tick - zone.born, meteorPeriod(sighting))
    landMeteors(frame, sighting, zone)
    drawMeteor(layers, frame, sighting, zone)
  },
  expired(frame, sighting) {
    const zone = frame.memory.rainZones.get(sighting.uid)
    if (!zone) return
    landMeteors(frame, sighting, zone)
    frame.memory.rainZones.delete(sighting.uid)
  },
}

function overlapsEarlierPatch({ world }: EntityFrame, sighting: FieldSighting): boolean {
  const { fields } = world
  for (const slot of fireSlots(world)) {
    if (sharesLotusPlace(world, slot, sighting)) return false
    if (!isLotusPatch(world, slot)) continue
    const gap = Math.hypot(fields.x[slot]! - sighting.x, fields.z[slot]! - sighting.z)
    if (gap < fields.radius[slot]! + sighting.radius) return true
  }
  return false
}

const lotusPatch: FieldLook = {
  draw(layers, frame, sighting) {
    if (!ownsFootprint(frame, sighting, undefined, sharesLotusPlace)) return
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
    landed(area, _record, context) {
      claimRain(area, context)
      return []
    },
  },
}
