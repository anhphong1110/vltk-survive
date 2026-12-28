import { BOOKS } from '../../art/effects/flipbook.ts'
import { VFX_SHEETS } from '../../art/effects/vfxSheets.ts'
import { FIXED_DT_SECONDS } from '../../contracts/constants.ts'
import type { GearSetId, LegendaryEffectId } from '../../contracts/gear.ts'
import type { SimEvent } from '../../contracts/simEvents.ts'
import { ENTITY_FLAGS, type WorldSnapshot } from '../../contracts/snapshot.ts'
import { LEGENDARY_SPECS_BY_ID } from '../../data/gear/legendaries.ts'
import { GEAR_SET_SPECS } from '../../data/gear/sets.ts'
import { toStage, type GroundPoint } from '../../shell/groundProjection.ts'
import type { HeroBuild } from '../../shell/battleRenderer.ts'
import { BOSS_CROWD_CONTROL_MULTIPLIER } from '../../sim/skills/hits.ts'
import { sized, type Clip } from './clips.ts'
import { CALM_LIFE_MS, isCalm, type EffectContext } from './effectTypes.ts'
import { chestAt, novaRing, onHip, pillar } from './huyenLoi/shared.ts'
import { sheetClip, type SheetCue } from './sheetClips.ts'

type GearEvent = Extract<SimEvent, { type: 'legendaryTriggered' | 'setTriggered' }>
type SetEvent = Extract<SimEvent, { type: 'setTriggered' }>
type Look = Omit<SheetCue, 'at' | 'ground' | 'follow'>
type LegendaryLook = (point: GroundPoint, context: EffectContext) => Clip[]

const SLASH_ANGLE = (35 * Math.PI) / 180
const BLOOD_TINT = 0xff803b
const GUARD_TINT = 0x80dcff
const BOSS_REACH_SU = 24
const FEATHER_PHASE_MS = (4 * 1000) / VFX_SHEETS['thunder/feather'].fps

const atChest = (point: GroundPoint, look: Look): Clip => sheetClip({ ...look, at: chestAt(point) })

const onGround = ({ x, z }: GroundPoint, look: Look): Clip => sheetClip({ ...look, at: toStage(x, z), ground: true })

const onHero = (look: Look, at = onHip): Clip => sheetClip({ ...look, at, follow: 'hero' })

const accent = (clip: Clip): Clip => ({ ...clip, extra: true })

function bloodShield(): Clip {
  return {
    ...onHero({ sheet: 'thunder/shell', radius: 39, lifeMs: Infinity, tint: BLOOD_TINT, alpha: 0.8 }),
    channel: 'bloodShield',
    holds: ({ hero }) => hero.hp > 0 && hero.shield > 0,
  }
}

function hasteFeather(side: -1 | 1): Clip {
  const look: Look = {
    sheet: 'thunder/feather',
    radius: 16,
    lifeMs: LEGENDARY_SPECS_BY_ID.ungCuoiGio.params.hasteSeconds * 1000,
    mirror: side < 0,
    phaseMs: side < 0 ? 0 : FEATHER_PHASE_MS,
  }
  return accent(onHero(look, { x: 23 * side, y: -13 }))
}

const gust = ({ x, z }: GroundPoint): Clip =>
  ({ ...sized(BOOKS.gust, 130), height: 90, at: toStage(x, z), layer: 'ground', life: 0.3 })

function bossAt({ x, z }: GroundPoint, { enemies }: Readonly<WorldSnapshot>): boolean {
  for (let slot = 0; slot < enemies.count; slot++) {
    if ((enemies.flags[slot]! & ENTITY_FLAGS.boss) === 0) continue
    if (Math.hypot(enemies.x[slot]! - x, enemies.z[slot]! - z) <= BOSS_REACH_SU) return true
  }
  return false
}

function weaponBranch(point: GroundPoint, { world, build }: EffectContext): Clip[] {
  const control = bossAt(point, world) ? BOSS_CROWD_CONTROL_MULTIPLIER : 1
  switch (build.gear.weaponElement) {
    case 'kim':
      return [atChest(point, { sheet: 'thunder/echo', radius: 27, angle: 0, lifeMs: 160 })]
    case 'moc':
      return [onHero({ sheet: 'thunder/twinFish', radius: 22, lifeMs: 240 })]
    case 'thuy':
      return [onGround(point, { sheet: 'thunder/frost', radius: 27, lifeMs: 1500 * control })]
    case 'tho':
      return [{ ...sized(BOOKS.burst, 54), at: chestAt(point), life: 0.3 * control }]
    default:
      return []
  }
}

const LEGENDARY_LOOKS: Record<LegendaryEffectId, LegendaryLook> = {
  canLongVan: (point) => {
    const slash: Look = { sheet: 'thunder/echo', radius: 33, lifeMs: 160 }
    return [
      atChest(point, { ...slash, angle: -SLASH_ANGLE }),
      accent(atChest(point, { ...slash, angle: SLASH_ANGLE, delayMs: 60 })),
    ]
  },
  doanHonDao: () => [],
  giapVayDong: (point) => [
    onGround(point, { sheet: 'thunder/nova', radius: LEGENDARY_SPECS_BY_ID.giapVayDong.params.novaRadius, lifeMs: 320 }),
    accent(onHero({ sheet: 'thunder/shell', radius: 42, lifeMs: 320 })),
  ],
  huyetTamY: () => [bloodShield()],
  muLongHac: () => [onHero({ sheet: 'thunder/feather', radius: 19, lifeMs: 600 }, { x: 22, y: -96 })],
  voAnhQuan: (point, { memory }) => {
    const radius = memory.lastImpactRadius
    if (radius <= 0) return []
    return [onGround(point, { sheet: 'thunder/nova', radius, delayMs: 80, lifeMs: 240, alpha: 0.72 })]
  },
  ungCuoiGio: (point) => [gust(point), hasteFeather(-1), hasteFeather(1)],
  hanBangLy: (point) => [
    onGround(point, { sheet: 'thunder/frost', radius: LEGENDARY_SPECS_BY_ID.hanBangLy.params.burstRadius, lifeMs: 260 }),
  ],
  ngocBoiSongNgu: () => [onHero({ sheet: 'thunder/twinFish', radius: 34, lifeMs: 400 })],
  amDuongBoi: (point, context) => [
    atChest(point, { sheet: 'thunder/twinFish', radius: 25, lifeMs: 300 }),
    ...weaponBranch(point, context).map(accent),
  ],
}

function ringRadius(setId: GearSetId): number {
  for (const bonus of GEAR_SET_SPECS.find(({ id }) => id === setId)?.bonuses[4] ?? []) {
    if (bonus.kind === 'triggered' && 'radius' in bonus.action) return bonus.action.radius
  }
  throw new Error(`Set ${setId} has no ring`)
}

function setClips(event: SetEvent): Clip[] {
  const { setId, trigger } = event
  if (trigger === 'hit') {
    return [pillar(event, 72, 0.24), accent(novaRing(event, ringRadius(setId), { lifeMs: 240 }))]
  }
  if (trigger === 'buffCast') return [onHero({ sheet: 'thunder/shell', radius: 48, lifeMs: 600, tint: GUARD_TINT })]
  return [onGround(event, { sheet: 'thunder/nova', radius: ringRadius(setId), lifeMs: 400, tint: GUARD_TINT })]
}

const calmed = (clip: Clip): Clip =>
  ({ ...clip, delay: 0, glow: 0, life: Math.min(clip.life, CALM_LIFE_MS / 1000) })

export function gearClips(event: GearEvent, context: EffectContext): Clip[] {
  const clips = event.type === 'setTriggered' ? setClips(event) : LEGENDARY_LOOKS[event.effectId](event, context)
  return isCalm(context) ? clips.slice(0, 1).map(calmed) : clips
}

function burns({ enemies }: Readonly<WorldSnapshot>, uid: number): boolean {
  const slot = enemies.uid.subarray(0, enemies.count).indexOf(uid)
  return slot >= 0 && (enemies.flags[slot]! & ENTITY_FLAGS.burning) !== 0
}

function flame(uid: number, { x, z }: GroundPoint): Clip {
  const clip = sheetClip({
    sheet: 'fire/burning', at: { x: 0, y: 0 }, follow: uid, fallback: toStage(x, z),
    radius: 15, lifeMs: Infinity, alpha: 0.85,
  })
  return accent({ ...clip, holds: (world) => burns(world, uid) })
}

export function burnClips(
  world: Readonly<WorldSnapshot>,
  { gear }: HeroBuild,
  lit: Set<number>,
  calm: boolean,
): Clip[] {
  if (calm || gear.weaponElement !== 'hoa' || !gear.legendaryEffectIds.includes('amDuongBoi')) {
    lit.clear()
    return []
  }
  for (const uid of lit) {
    if (!burns(world, uid)) lit.delete(uid)
  }
  const { enemies } = world
  const clips: Clip[] = []
  for (let slot = 0; slot < enemies.count; slot++) {
    const uid = enemies.uid[slot]!
    if ((enemies.flags[slot]! & ENTITY_FLAGS.burning) === 0 || lit.has(uid)) continue
    lit.add(uid)
    clips.push(flame(uid, { x: enemies.x[slot]!, z: enemies.z[slot]! }))
  }
  return clips
}

function blood(uid: number, { x, z }: GroundPoint, radius: number): Clip {
  return sheetClip({ sheet: 'fire/bleed', at: onHip, follow: uid, fallback: toStage(x, z), radius, lifeMs: 200 })
}

export function bleedClips(
  { enemies, elapsedSeconds }: Readonly<WorldSnapshot>,
  nextDrips: Map<number, number>,
  calm: boolean,
): Clip[] {
  const { bleedTickSeconds } = LEGENDARY_SPECS_BY_ID.doanHonDao.params
  const clips: Clip[] = []
  const bleeding = new Set<number>()
  for (let slot = 0; slot < enemies.count; slot++) {
    if ((enemies.flags[slot]! & ENTITY_FLAGS.bleeding) === 0) continue
    const uid = enemies.uid[slot]!
    const foe = { x: enemies.x[slot]!, z: enemies.z[slot]! }
    const due = nextDrips.get(uid)
    bleeding.add(uid)
    if (due === undefined) {
      const splash = blood(uid, foe, 27)
      clips.push(calm ? calmed(splash) : splash)
      nextDrips.set(uid, elapsedSeconds + bleedTickSeconds)
    } else if (elapsedSeconds > due - FIXED_DT_SECONDS / 2) {
      if (!calm) clips.push(accent({ ...blood(uid, foe, 14), alpha: 0.68 }))
      nextDrips.set(uid, due + bleedTickSeconds)
    }
  }
  for (const uid of nextDrips.keys()) {
    if (!bleeding.has(uid)) nextDrips.delete(uid)
  }
  return clips
}
