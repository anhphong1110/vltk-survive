import { MAX_ACTIVE_ENEMIES } from '../../contracts/constants.ts'
import { affixBit } from '../../contracts/enemies.ts'
import { ENTITY_FLAGS, type WorldSnapshot } from '../../contracts/snapshot.ts'
import { ELITE_AFFIX_CATALOG } from '../../data/enemies/affixes.ts'
import { ALL_BOSSES, ALL_ENEMIES } from '../../data/roster.ts'
import type { GroundPoint } from '../../shell/groundProjection.ts'
import { slotOfEnemy } from './enemySlots.ts'
import { foeHeightSu } from './foes.ts'

export type SightedFoe = GroundPoint & { heightSu: number; hpRatio: number }

export type FoeBody = GroundPoint & { uid: number; radius: number; elite: boolean }

export interface FoeSightings {
  bodies(world: Readonly<WorldSnapshot>): FoeBody[]
  note(world: Readonly<WorldSnapshot>): void
  heightOf(world: Readonly<WorldSnapshot>, uid: number): number | undefined
  heightAt(world: Readonly<WorldSnapshot>, point: GroundPoint): number | undefined
  armorOf(world: Readonly<WorldSnapshot>, uid: number): number | undefined
  weakestWithin(area: GroundPoint & { radius: number }): SightedFoe | undefined
  clear(): void
}

const BASE_ARMOR: ReadonlyMap<string, number> = new Map(
  [...ALL_ENEMIES, ...ALL_BOSSES].map(({ id, armor }) => [id, armor]),
)

const isEliteOrBoss = ({ enemies }: Readonly<WorldSnapshot>, slot: number): boolean =>
  (enemies.flags[slot]! & (ENTITY_FLAGS.elite | ENTITY_FLAGS.boss)) !== 0

function foeArmor({ enemies, hostileKinds }: Readonly<WorldSnapshot>, slot: number): number {
  const guarded = (enemies.affixMask[slot]! & affixBit('hoGiap')) !== 0
  const bonus = guarded ? ELITE_AFFIX_CATALOG.hoGiap.params.armorBonus : 0
  return (BASE_ARMOR.get(hostileKinds[enemies.kindIndex[slot]!]!) ?? 0) + bonus
}

export function createFoeSightings(): FoeSightings {
  const uids = new Float64Array(MAX_ACTIVE_ENEMIES)
  const xs = new Float64Array(MAX_ACTIVE_ENEMIES)
  const zs = new Float64Array(MAX_ACTIVE_ENEMIES)
  const radii = new Float64Array(MAX_ACTIVE_ENEMIES)
  const heights = new Float64Array(MAX_ACTIVE_ENEMIES)
  const hpRatios = new Float64Array(MAX_ACTIVE_ENEMIES)
  const armors = new Float64Array(MAX_ACTIVE_ENEMIES)
  const elites = new Uint8Array(MAX_ACTIVE_ENEMIES)
  let count = 0

  const noted = (uid: number, values: Float64Array) => {
    for (let index = 0; index < count; index++) {
      if (uids[index] === uid) return values[index]
    }
    return undefined
  }

  return {
    note(world) {
      const { enemies } = world
      count = enemies.count
      for (let slot = 0; slot < count; slot++) {
        uids[slot] = enemies.uid[slot]!
        xs[slot] = enemies.x[slot]!
        zs[slot] = enemies.z[slot]!
        radii[slot] = enemies.radius[slot]!
        heights[slot] = foeHeightSu(world, slot)
        hpRatios[slot] = enemies.hpRatio[slot]!
        armors[slot] = foeArmor(world, slot)
        elites[slot] = Number(isEliteOrBoss(world, slot))
      }
    },
    bodies(world) {
      const { enemies } = world
      const living = Array.from({ length: enemies.count }, (_, slot): FoeBody => ({
        uid: enemies.uid[slot]!,
        x: enemies.x[slot]!,
        z: enemies.z[slot]!,
        radius: enemies.radius[slot]!,
        elite: isEliteOrBoss(world, slot),
      }))
      const alive = new Set(living.map(({ uid }) => uid))
      for (let index = 0; index < count; index++) {
        if (alive.has(uids[index]!)) continue
        living.push({ uid: uids[index]!, x: xs[index]!, z: zs[index]!, radius: radii[index]!, elite: elites[index] === 1 })
      }
      return living
    },
    heightOf(world, uid) {
      const slot = slotOfEnemy(world, uid)
      return slot >= 0 ? foeHeightSu(world, slot) : noted(uid, heights)
    },
    armorOf(world, uid) {
      const slot = slotOfEnemy(world, uid)
      return slot >= 0 ? foeArmor(world, slot) : noted(uid, armors)
    },
    weakestWithin({ x, z, radius }) {
      let weakest: SightedFoe | undefined
      for (let index = 0; index < count; index++) {
        if (Math.hypot(xs[index]! - x, zs[index]! - z) > radius + radii[index]!) continue
        if (weakest && hpRatios[index]! >= weakest.hpRatio) continue
        weakest = { x: xs[index]!, z: zs[index]!, heightSu: heights[index]!, hpRatio: hpRatios[index]! }
      }
      return weakest
    },
    heightAt(world, { x, z }) {
      const { enemies } = world
      let nearest = Infinity
      let height: number | undefined
      for (let slot = 0; slot < enemies.count; slot++) {
        const gap = Math.hypot(enemies.x[slot]! - x, enemies.z[slot]! - z)
        if (gap > enemies.radius[slot]! || gap >= nearest) continue
        nearest = gap
        height = foeHeightSu(world, slot)
      }
      for (let index = 0; index < count; index++) {
        const gap = Math.hypot(xs[index]! - x, zs[index]! - z)
        if (gap > radii[index]! || gap >= nearest) continue
        nearest = gap
        height = heights[index]
      }
      return height
    },
    clear() {
      count = 0
    },
  }
}
