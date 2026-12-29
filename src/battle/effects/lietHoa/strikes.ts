import { VFX_SHEETS } from '../../../art/effects/vfxSheets.ts'
import { heroArt } from '../../../art/figures/heroArt.ts'
import type { Point } from '../../../art/point.ts'
import { FIXED_DT_SECONDS } from '../../../contracts/constants.ts'
import { ELEMENTS } from '../../../contracts/elements.ts'
import type { SkillId } from '../../../contracts/skills.ts'
import { ENTITY_FLAGS } from '../../../contracts/snapshot.ts'
import { DEPTH_SCALE, stageAngleOfGround, toStage, type GroundPoint } from '../../../shell/groundProjection.ts'
import { slotOfEnemy } from '../../draw/enemySlots.ts'
import { foeHeightSu } from '../../draw/foes.ts'
import { interpolate } from '../../draw/interpolate.ts'
import { groundMatrix } from '../../geometry/groundTransform.ts'
import { paintBattleClip, type Clip } from '../clips.ts'
import type { EffectContext, GroundArea } from '../effectTypes.ts'
import { sheetClip, type SheetCue } from '../sheetClips.ts'
import {
  burstHit,
  foeAt,
  hipRise,
  novaRing,
  pillar,
  struckFoe,
  type ClipArt,
  type DamageEvent,
  type SkillLook,
} from '../skillClips.ts'
import type { FrameLook } from '../skillLooks.ts'
import { firstThisTick, markedThisTick, markThisTick, recordOf, variantOf, type CastRecord, type HitPoint } from '../skillMemory.ts'
import { skillDelivery, skillEffect, skillExplosionRadiusSu } from '../skillVfxCatalog.ts'

export const HERO_CHEST: Point = { x: 0, y: -heroArt('lietHoa').hipAboveFeet }

const HIT_MS = 180
const BLAST_MS = 300
const AIR_BURST_MAX_RADIUS = 60
const CUT_LIFT = 42
const CUT_MS = 240
const CUT_DEGREES = [-30, 30] as const
const OPPOSED_CUT_DEGREES = [-45, 135] as const
const NARROWED_HEIGHT = 0.7
const PHOENIX_MS = 380
const PHOENIX_RISE = 48
const PHOENIX_RADIUS: Partial<Record<string, number>> = { 'phuongHoangNietBan-a': 102, 'phuongHoangNietBan-b': 94 }
const BASE_PHOENIX_RADIUS = 84
const SWEEP_MS = 250
const SWEEP_JITTER_TICKS = 2
const GUARD_PULSE_RADIUS = 42
const GUARD_PULSE = { lifeMs: 240, alpha: 0.52 }
const SEAL_RADIUS = 32

export const emberFlare = (radius: number, lifeMs: number): Clip =>
  sheetClip({ sheet: 'fire/cast', at: HERO_CHEST, radius, lifeMs, follow: 'hero' })

const emberBurst: ClipArt = (at, radius) => sheetClip({ sheet: 'fire/burst', at, radius, lifeMs: HIT_MS })

export const fireBlast = ({ x, z }: GroundPoint, radius: number): Clip =>
  sheetClip({ sheet: 'fire/blast', at: toStage(x, z), radius, lifeMs: BLAST_MS, ground: true })

export const fireHit = (point: HitPoint, radius: number): Clip =>
  radius > AIR_BURST_MAX_RADIUS ? fireBlast(point, radius) : burstHit(point, radius, 0, emberBurst)

const fireRing = (center: GroundPoint, radius: number, options: Pick<SheetCue, 'lifeMs' | 'alpha' | 'fade'>): Clip =>
  novaRing(center, radius, options, 'fire/ring')

const contactHit = (radius: number): SkillLook => ({
  damaged: (event, context) => [fireHit(struckFoe(event, context), radius)],
})

function executedFoe(skillId: SkillId, { variant }: CastRecord, area: GroundArea, context: EffectContext) {
  const ratio = skillEffect(skillId, variant, 'execute')?.hpRatio
  const foe = context.memory.foes.weakestWithin(area)
  return ratio !== undefined && foe && foe.hpRatio <= ratio ? foe : undefined
}

function cut({ x, z, radius }: GroundArea, angle: number, narrowed: boolean): Clip {
  const feet = toStage(x, z)
  const cue = { sheet: 'fire/viemBocTram', at: { x: feet.x, y: feet.y - CUT_LIFT }, radius, lifeMs: CUT_MS } as const
  if (!narrowed) return sheetClip({ ...cue, angle })
  return sheetClip({ ...cue, matrix: { spin: angle, scaleX: 1, scaleY: NARROWED_HEIGHT, tilt: 0 } })
}

const viemBoc: SkillLook = {
  landed(area, record, context) {
    const second = record.beat % 2
    const degrees = record.variant === 'viemBocTram-b' ? OPPOSED_CUT_DEGREES : CUT_DEGREES
    const angle = stageAngleOfGround(record.facing) + (degrees[second]! * Math.PI) / 180
    const executed = executedFoe('viemBocTram', record, area, context)
    return [
      cut(area, angle, executed !== undefined),
      ...(second === 0 ? [fireRing(area, area.radius, { lifeMs: CUT_MS, fade: true })] : []),
      ...(executed ? [fireHit(executed, 26)] : []),
    ]
  },
  damaged({ enemyUid }, { memory, build, world }) {
    if (skillExplosionRadiusSu('viemBocTram', recordOf(memory, build, 'viemBocTram').variant) !== undefined) {
      markThisTick(memory, `viem:${enemyUid}`, world.tick)
    }
    return []
  },
  killed(event, { memory, build, world }) {
    if (!markedThisTick(memory, `viem:${event.enemyUid}`, world.tick)) return []
    const { variant, radiusScale } = recordOf(memory, build, 'viemBocTram')
    return [fireBlast(event, skillExplosionRadiusSu('viemBocTram', variant)! * radiusScale)]
  },
}

const risingPhoenix: ClipArt = (at, radius) => ({
  ...sheetClip({ sheet: 'fire/phuongHoangNietBan', at, radius, lifeMs: PHOENIX_MS }),
  travel: { x: 0, y: -PHOENIX_RISE },
})

const phuong: SkillLook = {
  landed(area, record, context) {
    const radius = PHOENIX_RADIUS[record.variant ?? ''] ?? BASE_PHOENIX_RADIUS
    const executed = executedFoe('phuongHoangNietBan', record, area, context)
    return [
      pillar(area, radius, PHOENIX_MS / 1000, risingPhoenix),
      fireRing(area, area.radius, { lifeMs: PHOENIX_MS, fade: true }),
      ...(record.variant === 'phuongHoangNietBan-a' ? [fireBlast(area, area.radius)] : []),
      ...(executed ? [fireHit(executed, 38)] : []),
    ]
  },
  damaged({ enemyUid }, { memory, build, world }) {
    const { variant } = recordOf(memory, build, 'phuongHoangNietBan')
    if (skillEffect('phuongHoangNietBan', variant, 'healOnKill')) {
      markThisTick(memory, `phuong:${enemyUid}`, world.tick)
    }
    return []
  },
  killed({ enemyUid }, { memory, world }) {
    const healed = markedThisTick(memory, `phuong:${enemyUid}`, world.tick)
    return healed && firstThisTick(memory, 'phuongRebirth', world.tick) ? [emberFlare(38, 260)] : []
  },
}

function isSweepHit({ variant, tick }: CastRecord, context: EffectContext): boolean {
  const delivery = skillDelivery('hoaLienTram', variant)
  if (delivery?.kind !== 'cone') return false
  const since = context.world.tick - tick
  const gap = delivery.hitIntervalSeconds / FIXED_DT_SECONDS
  return Array.from({ length: delivery.hits }, (_, hit) => Math.abs(since - hit * gap))
    .some((off) => off <= SWEEP_JITTER_TICKS)
}

function stackBurn({ enemyUid }: DamageEvent, { variant }: CastRecord, { world, memory }: EffectContext): void {
  const burn = skillEffect('hoaLienTram', variant, 'burn')
  const slot = slotOfEnemy(world, enemyUid)
  if (!burn || slot < 0) return
  const known = memory.burnStacks.get(enemyUid)
  const alight = known !== undefined && world.tick <= known.until
  const most = ELEMENTS[world.enemies.elementIndex[slot]!] === burn.stackElement ? burn.maxStacks : 1
  const stacks = alight ? Math.min(most, known.stacks + 1) : 1
  memory.burnStacks.set(enemyUid, { stacks, until: world.tick + Math.round(burn.seconds / FIXED_DT_SECONDS) })
}

const hoaLien: SkillLook = {
  landed({ radius, facing = 0, halfAngle = 0 }, { variant }) {
    const delivery = skillDelivery('hoaLienTram', variant)
    if (delivery?.kind !== 'cone') return []
    return Array.from({ length: delivery.hits }, (_, hit) => sheetClip({
      sheet: 'fire/hoaLienTram',
      at: { x: 0, y: 0 },
      follow: 'hero',
      radius,
      lifeMs: SWEEP_MS,
      delayMs: hit * delivery.hitIntervalSeconds * 1000,
      matrix: groundMatrix(facing, 1, (hit % 2 ? -1 : 1) / DEPTH_SCALE),
      wedge: halfAngle,
      ground: true,
    }))
  },
  damaged(event, context) {
    const record = recordOf(context.memory, context.build, 'hoaLienTram')
    if (!isSweepHit(record, context)) return []
    stackBurn(event, record, context)
    const armored = skillEffect('hoaLienTram', record.variant, 'vsArmor')
    const armor = context.memory.foes.armorOf(context.world, event.enemyUid) ?? 0
    return armored && armor >= armored.minArmor ? [fireHit(struckFoe(event, context), 26)] : []
  },
}

const chuTuoc: SkillLook = {
  landed: (area, { beat }, context) => (beat === 0 ? [] : [fireHit(foeAt(area, context), area.radius)]),
}

function guardsHero({ enemyUid }: DamageEvent, { variant, radiusScale }: CastRecord, { world }: EffectContext): boolean {
  const delivery = skillDelivery('cuuDuongLienHoa', variant)
  const slot = slotOfEnemy(world, enemyUid)
  if (!skillEffect('cuuDuongLienHoa', variant, 'eliteShield') || delivery?.kind !== 'orbit' || slot < 0) return false
  const { enemies, hero } = world
  if ((enemies.flags[slot]! & (ENTITY_FLAGS.elite | ENTITY_FLAGS.boss)) === 0) return false
  const gap = Math.hypot(enemies.x[slot]! - hero.x, enemies.z[slot]! - hero.z)
  const off = Math.abs(gap - delivery.orbitRadius * radiusScale)
  return off <= delivery.bladeRadius * radiusScale + enemies.radius[slot]!
}

const cuuDuong: SkillLook = {
  damaged(event, context) {
    const { memory, build, world } = context
    if (!firstThisTick(memory, `lotus:${event.enemyUid}`, world.tick)) return []
    const record = recordOf(memory, build, 'cuuDuongLienHoa')
    const contact = skillEffect('cuuDuongLienHoa', record.variant, 'contactBlast')!.radius * record.radiusScale
    const pulses = guardsHero(event, record, context) && firstThisTick(memory, 'lotusGuard', world.tick)
    return [
      fireHit(struckFoe(event, context), contact),
      ...(pulses ? [fireRing(world.hero, GUARD_PULSE_RADIUS, GUARD_PULSE)] : []),
    ]
  },
}

export const STRIKE_LOOKS: Partial<Record<SkillId, SkillLook>> = {
  hoaTienLienChau: contactHit(19),
  phiDaoHoiToan: contactHit(20),
  viemBocTram: viemBoc,
  phuongHoangNietBan: phuong,
  hoaLienTram: hoaLien,
  chuTuocAn: chuTuoc,
  cuuDuongLienHoa: cuuDuong,
}

export const drawSeals: FrameLook = (layers, { world, build, alpha, seconds, warnings, calm, reduceFlash }) => {
  const { enemies } = world
  const { fps, frames } = VFX_SHEETS['fire/chuTuocAn']
  const rate = variantOf(build, 'chuTuocAn') === 'chuTuocAn-b' ? 24 / fps : 1
  for (let slot = 0; slot < enemies.count; slot++) {
    if ((enemies.flags[slot]! & ENTITY_FLAGS.sealed) === 0) continue
    const feet = toStage(
      interpolate(enemies.previousX[slot]!, enemies.x[slot]!, alpha),
      interpolate(enemies.previousZ[slot]!, enemies.z[slot]!, alpha),
    )
    const at = { x: feet.x, y: feet.y - hipRise(foeHeightSu(world, slot)) }
    const seal = sheetClip({ sheet: 'fire/chuTuocAn', at, radius: SEAL_RADIUS, lifeMs: Infinity })
    const age = seconds * rate + (enemies.uid[slot]! % frames) / fps
    paintBattleClip(layers, { ...seal, still: calm }, age, warnings, reduceFlash)
  }
}
