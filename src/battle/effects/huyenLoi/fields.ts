import { BOOKS } from '../../../art/effects/flipbook.ts'
import { ENTITY_FLAGS } from '../../../contracts/snapshot.ts'
import { toStage, type GroundPoint } from '../../../shell/groundProjection.ts'
import { slotOfEnemy } from '../../draw/enemySlots.ts'
import { groundClip, sized, type Clip } from '../clips.ts'
import type { EffectContext, GroundArea } from '../effectTypes.ts'
import { accentHit, burstHit, foeAt, struckFoe, type SkillLook } from '../skillClips.ts'
import { firstThisTick, pointsAt, recordOf, rememberAt } from '../skillMemory.ts'
import { boltBetween } from './shared.ts'

const GUST_SECONDS = 0.44
const NET_HIT_WIDTH = 47

type NetSkillId = 'tranPhu' | 'thienLoiVong'

// A field's last pulse removes it from the snapshot, so its sighting still stands in for it.
function fieldAt(skillId: NetSkillId, point: GroundPoint, { world, build, memory }: EffectContext) {
  const areas = new Map<number, GroundArea>()
  for (const [uid, sighting] of memory.fields) if (sighting.skillId === skillId) areas.set(uid, sighting)
  const { fields } = world
  for (let slot = 0; slot < fields.count; slot++) {
    if (fields.hostile[slot] || world.effectKinds[fields.kindIndex[slot]!] !== skillId) continue
    areas.set(fields.uid[slot]!, { x: fields.x[slot]!, z: fields.z[slot]!, radius: fields.radius[slot]! })
  }
  const gap = ({ x, z }: GroundPoint) => Math.hypot(point.x - x, point.z - z)
  const [nearest] = [...areas].toSorted(([, a], [, b]) => gap(a) - gap(b))
  if (!nearest) return undefined
  const [uid, { x, z, radius }] = nearest
  const variant = memory.fields.get(uid)?.variant ?? recordOf(memory, build, skillId).variant
  return { uid, variant, x, z, radius }
}

function reverseGust(skillId: NetSkillId, field: ReturnType<typeof fieldAt>, context: EffectContext): Clip[] {
  const { world, memory } = context
  if (field?.variant !== `${skillId}-a` || !firstThisTick(memory, `gust:${field.uid}`, world.tick)) return []
  return [{ ...groundClip('gust', field), life: GUST_SECONDS, layer: 'ground', reverse: true, alpha: 0.55 }]
}

function isStrong(uid: number, { world, memory }: EffectContext): boolean {
  const slot = slotOfEnemy(world, uid)
  if (slot < 0) return memory.elites.has(uid)
  return (world.enemies.flags[slot]! & (ENTITY_FLAGS.elite | ENTITY_FLAGS.boss)) !== 0
}

const tranPhu: SkillLook = {
  landed: (area) => [{ ...sized(BOOKS.ward, 96), at: toStage(area.x, area.z), life: 0.58 }],
  damaged: (event, context) => reverseGust('tranPhu', fieldAt('tranPhu', event, context), context),
}

const thienLoiVong: SkillLook = {
  landed: (area, record, context) => {
    const { world, memory } = context
    if (record.beat === 0) return []
    rememberAt(memory.bolts, world.tick, area)
    const gap = ({ x, z }: GroundPoint) => Math.hypot(x - area.x, z - area.z)
    const dead = pointsAt(memory.deaths, world.tick).filter((point) => gap(point) >= 1)
    const [origin] = dead.toSorted((a, b) => gap(a) - gap(b))
    const struck = foeAt(area, context)
    return [...(origin ? boltBetween(foeAt(origin, context), struck) : []), accentHit(struck)]
  },
  damaged: (event, context) => {
    const { world, build, memory } = context
    if (pointsAt(memory.bolts, world.tick).some(({ x, z }) => x === event.x && z === event.z)) return []
    const field = fieldAt('thienLoiVong', event, context)
    const variant = field?.variant ?? recordOf(memory, build, 'thienLoiVong').variant
    if (variant !== 'thienLoiVong-b') return reverseGust('thienLoiVong', field, context)
    if (!isStrong(event.enemyUid, context)) return []
    if (!firstThisTick(memory, `netBurst:${event.enemyUid}`, world.tick)) return []
    return [burstHit(struckFoe(event, context), NET_HIT_WIDTH)]
  },
}

const loiKiemTran: SkillLook = {
  damaged: (event, context) => {
    const struck = struckFoe(event, context)
    context.memory.orbitHits.push(struck)
    return [burstHit(struck)]
  },
}

export const FIELD_SKILL_LOOKS = { tranPhu, thienLoiVong, loiKiemTran } satisfies Record<string, SkillLook>
