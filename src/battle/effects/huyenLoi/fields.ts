import { BOOKS } from '../../../art/effects/flipbook.ts'
import type { SkillId } from '../../../contracts/skills.ts'
import { ENTITY_FLAGS } from '../../../contracts/snapshot.ts'
import { toStage, type GroundPoint } from '../../../shell/groundProjection.ts'
import { groundClip, sized, type Clip } from '../clips.ts'
import type { EffectContext, GroundArea } from '../effectTypes.ts'
import { firstThisTick, pointsAt, recordOf, rememberAt } from '../skillMemory.ts'
import { accentHit, boltBetween, thunderHit, type DamageEvent, type SkillLook } from './shared.ts'

const GUST_SECONDS = 0.44
const NET_HIT_WIDTH = 47

function fieldAt(skillId: SkillId, point: GroundPoint, { world }: EffectContext) {
  const { fields } = world
  let nearest: (GroundArea & { uid: number }) | undefined
  let gap = Infinity
  for (let slot = 0; slot < fields.count; slot++) {
    if (fields.hostile[slot] || world.effectKinds[fields.kindIndex[slot]!] !== skillId) continue
    const x = fields.x[slot]!
    const z = fields.z[slot]!
    const distance = Math.hypot(point.x - x, point.z - z)
    if (distance < gap) {
      gap = distance
      nearest = { uid: fields.uid[slot]!, x, z, radius: fields.radius[slot]! }
    }
  }
  return nearest
}

function reverseGust(skillId: 'tranPhu' | 'thienLoiVong', event: DamageEvent, context: EffectContext): Clip[] {
  const { world, build, memory } = context
  const field = fieldAt(skillId, event, context)
  if (!field) return []
  const variant = memory.fields.get(field.uid)?.variant ?? recordOf(memory, build, skillId).variant
  if (variant !== `${skillId}-a` || !firstThisTick(memory, `gust:${field.uid}`, world.tick)) return []
  return [{ ...groundClip('gust', field), life: GUST_SECONDS, layer: 'ground', reverse: true, alpha: 0.55 }]
}

function isStrong(uid: number, { world: { enemies }, memory }: EffectContext): boolean {
  const slot = enemies.uid.subarray(0, enemies.count).indexOf(uid)
  if (slot < 0) return memory.elites.has(uid)
  return (enemies.flags[slot]! & (ENTITY_FLAGS.elite | ENTITY_FLAGS.boss)) !== 0
}

const tranPhu: SkillLook = {
  landed: (area) => [{ ...sized(BOOKS.ward, 96), at: toStage(area.x, area.z), life: 0.58 }],
  damaged: (event, context) => reverseGust('tranPhu', event, context),
}

const thienLoiVong: SkillLook = {
  landed: (area, record, { world, memory }) => {
    if (record.beat === 0) return []
    rememberAt(memory.bolts, world.tick, area)
    const gap = ({ x, z }: GroundPoint) => Math.hypot(x - area.x, z - area.z)
    const dead = pointsAt(memory.deaths, world.tick).filter((point) => gap(point) >= 1)
    const [origin] = dead.toSorted((a, b) => gap(a) - gap(b))
    return [...(origin ? boltBetween(origin, area) : []), accentHit(area)]
  },
  damaged: (event, context) => {
    const { world, build, memory } = context
    const { variant } = recordOf(memory, build, 'thienLoiVong')
    if (variant !== 'thienLoiVong-b') return reverseGust('thienLoiVong', event, context)
    const fromBolt = pointsAt(memory.bolts, world.tick).some(({ x, z }) => x === event.x && z === event.z)
    return !fromBolt && isStrong(event.enemyUid, context) ? [thunderHit(event, NET_HIT_WIDTH)] : []
  },
}

const loiKiemTran: SkillLook = {
  damaged: (event) => [thunderHit(event)],
}

export const FIELD_LOOKS = { tranPhu, thienLoiVong, loiKiemTran } satisfies Record<string, SkillLook>
