import { BOOKS } from '../../../art/effects/flipbook.ts'
import { VFX_SHEETS } from '../../../art/effects/vfxSheets.ts'
import { FIXED_DT_SECONDS } from '../../../contracts/constants.ts'
import type { WorldSnapshot } from '../../../contracts/snapshot.ts'
import { DEPTH_SCALE, toStage, type GroundPoint } from '../../../shell/groundProjection.ts'
import { slotOfEnemy } from '../../draw/enemySlots.ts'
import { groundMatrix } from '../../geometry/groundTransform.ts'
import { sized, type Clip } from '../clips.ts'
import { isCalmContext, type EffectContext } from '../effectTypes.ts'
import { sheetClip } from '../sheetClips.ts'
import {
  accentHit, foeAt, novaRing, pillar, struckFoe,
  type DamageEvent, type KillEvent, type SkillLook,
} from '../skillClips.ts'
import { firstThisTick, markedThisTick, markThisTick, recordOf, type CastRecord } from '../skillMemory.ts'
import { skillDelivery, skillLifeSeconds, skillNovaRadiusSu, SKILL_VFX_SPECS } from '../skillVfxCatalog.ts'
import { boltBetween, slant } from './shared.ts'

const HOP_SECONDS = 0.03
const RETURN_SLANT_WIDTH = 52
const FISSURE_ART_HALF_ANGLE = 0.26
const ROUNDING = 1e-6

type NovaDelivery = Extract<NonNullable<ReturnType<typeof skillDelivery>>, { kind: 'nova' }>

function chainHit(event: DamageEvent, context: EffectContext): Clip[] {
  const { world, memory } = context
  const { chain } = memory
  if (event.element !== SKILL_VFX_SPECS.lienLoi.element) return []
  if (chain.tick !== world.tick) {
    Object.assign(chain, {
      tick: world.tick, x: world.hero.x, z: world.hero.z, heightSu: undefined, hops: 0, struck: new Set(),
    })
  }
  const delay = isCalmContext(context) ? 0 : chain.hops * HOP_SECONDS
  const returning = chain.struck.has(event.enemyUid)
  const foe = struckFoe(event, context)
  const clips = [...boltBetween(chain, foe, delay), accentHit(foe, undefined, delay)]
  if (returning) clips.push({ ...slant(event, RETURN_SLANT_WIDTH, false, 0.18), delay })
  chain.struck.add(event.enemyUid)
  Object.assign(chain, { ...foe, hops: chain.hops + 1 })
  return clips
}

function drumRing(center: GroundPoint, record: CastRecord): Clip[] {
  const delivery = skillDelivery('loiTrong', record.variant)
  if (delivery?.kind !== 'nova') return []
  const radius = (delivery.radius + delivery.radiusStep * record.beat) * record.radiusScale
  return [novaRing(center, radius)]
}

// Haste only brings a pulse forward, so the tick gives the earliest pulse this can be.
function pulseByTiming(intervalSeconds: number, elapsedTicks: number): number {
  return Math.floor(((elapsedTicks - 1) * FIXED_DT_SECONDS) / intervalSeconds + ROUNDING) + 1
}

function pulseByReach(delivery: NovaDelivery, scale: number, hit: DamageEvent, world: Readonly<WorldSnapshot>): number {
  const slot = slotOfEnemy(world, hit.enemyUid)
  if (slot < 0) return 0
  const { hero, enemies } = world
  const short = Math.hypot(hit.x - hero.x, hit.z - hero.z) - enemies.radius[slot]! - delivery.radius * scale
  return Math.ceil(short / (delivery.radiusStep * scale) - ROUNDING)
}

function drumClap(center: GroundPoint): Clip {
  return { ...sized(BOOKS.clap, 142), at: toStage(center.x, center.z), life: skillLifeSeconds('loiTrong'), from: 0.6 }
}

const loiTrong: SkillLook = {
  landed: (area, record) => {
    const rings = drumRing(area, record)
    return record.variant === 'loiTrong-b' ? [...rings, drumClap(area)] : rings
  },
  damaged: (event, { world, build, memory }) => {
    const record = recordOf(memory, build, 'loiTrong')
    const delivery = skillDelivery('loiTrong', record.variant)
    if (delivery?.kind !== 'nova' || record.beat + 1 >= delivery.pulses) return []
    if (world.tick <= record.tick || !firstThisTick(memory, 'loiTrong', world.tick)) return []
    const pulse = Math.max(
      record.beat + 1,
      pulseByTiming(delivery.pulseIntervalSeconds, world.tick - record.tick),
      pulseByReach(delivery, record.radiusScale, event, world),
    )
    record.beat = Math.min(delivery.pulses - 1, pulse)
    return drumRing(world.hero, record)
  },
}

function fissures(center: GroundPoint, record: CastRecord): Clip[] {
  const { facing, halfAngle, range } = record
  if (halfAngle <= 0) return []
  const lanes = Math.ceil(halfAngle / FISSURE_ART_HALF_ANGLE - 1e-6)
  const laneHalf = halfAngle / lanes
  const art = VFX_SHEETS['thunder/lietDiaChan']
  const along = range / art.radius
  const across = (along * Math.tan(laneHalf)) / Math.tan(FISSURE_ART_HALF_ANGLE) / DEPTH_SCALE
  return Array.from({ length: lanes }, (_, lane) =>
    sheetClip({
      sheet: 'thunder/lietDiaChan',
      at: toStage(center.x, center.z),
      radius: art.radius,
      matrix: groundMatrix(facing - halfAngle + (lane * 2 + 1) * laneHalf, along, across),
      lifeMs: SKILL_VFX_SPECS.lietDiaChan.lifetimeMs,
      ground: true,
    }),
  )
}

const lietDiaChan: SkillLook = {
  landed: (area, record) => fissures(area, record),
  damaged: (_event, { world, build, memory }) => {
    const record = recordOf(memory, build, 'lietDiaChan')
    const delivery = skillDelivery('lietDiaChan', record.variant)
    if (delivery?.kind !== 'cone' || record.beat + 1 >= delivery.hits) return []
    if (world.tick <= record.tick || !firstThisTick(memory, 'lietDiaChan', world.tick)) return []
    record.beat += 1
    return fissures(world.hero, record)
  },
}

const thienTeTanLoi: SkillLook = {
  landed: (area, record, context) => {
    const { lifetimeMs } = SKILL_VFX_SPECS.thienTeTanLoi
    const ring = record.beat === 0 ? [novaRing(area, area.radius, { lifeMs: lifetimeMs })] : []
    return [pillar(area, 82, skillLifeSeconds('thienTeTanLoi')), ...ring, accentHit(foeAt(area, context))]
  },
  damaged: ({ enemyUid }, { world, memory }) => {
    markThisTick(memory, `thienTeTanLoi:${enemyUid}`, world.tick)
    return []
  },
  killed: ({ enemyUid, x, z }: KillEvent, { world, build, memory }) => {
    const { variant } = recordOf(memory, build, 'thienTeTanLoi')
    const struck = markedThisTick(memory, `thienTeTanLoi:${enemyUid}`, world.tick)
    if (variant !== 'thienTeTanLoi-b' || !struck) return []
    return [false, true].map((mirrored) => slant({ x, z }, 72, mirrored, 0.2))
  },
}

const nguLoiOanhDinh: SkillLook = {
  landed: (area, record, context) => {
    const strike = record.variant === 'nguLoiOanhDinh-b'
      ? pillar(area, 92, skillLifeSeconds('nguLoiOanhDinh'))
      : slant(area, 68, record.beat % 2 === 1, 0.2)
    const nova = skillNovaRadiusSu('nguLoiOanhDinh', record.variant)
    const ring = record.beat === 0 && nova !== undefined
      ? [novaRing(area, nova * record.radiusScale, { lifeMs: 320 })]
      : []
    return [strike, ...ring, accentHit(foeAt(area, context), 74)]
  },
}

const loiTruongTran: SkillLook = {
  landed: (area, record) => {
    const staff = sheetClip({
      sheet: 'thunder/loiTruongTran',
      at: toStage(area.x, area.z),
      radius: area.radius,
      lifeMs: record.variant === 'loiTruongTran-a' ? 160 : 240,
    })
    return record.variant === 'loiTruongTran-b' ? [staff, novaRing(area, area.radius, { lifeMs: 300 })] : [staff]
  },
}

export const STRIKE_LOOKS = {
  lienLoi: { damaged: chainHit },
  loiTrong,
  lietDiaChan,
  thienTeTanLoi,
  nguLoiOanhDinh,
  loiTruongTran,
} satisfies Record<string, SkillLook>
