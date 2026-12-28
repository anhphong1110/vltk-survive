import { MAX_ACTIVE_ENEMIES } from '../../contracts/constants.ts'
import type { WorldSnapshot } from '../../contracts/snapshot.ts'
import type { GroundPoint } from '../../shell/groundProjection.ts'
import { foeHeightSu } from './foes.ts'

export interface FoeSightings {
  note(world: Readonly<WorldSnapshot>): void
  heightOf(world: Readonly<WorldSnapshot>, uid: number): number | undefined
  heightAt(world: Readonly<WorldSnapshot>, point: GroundPoint): number | undefined
  clear(): void
}

export function createFoeSightings(): FoeSightings {
  const uids = new Float64Array(MAX_ACTIVE_ENEMIES)
  const xs = new Float64Array(MAX_ACTIVE_ENEMIES)
  const zs = new Float64Array(MAX_ACTIVE_ENEMIES)
  const radii = new Float64Array(MAX_ACTIVE_ENEMIES)
  const heights = new Float64Array(MAX_ACTIVE_ENEMIES)
  let count = 0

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
      }
    },
    heightOf(world, uid) {
      const { enemies } = world
      for (let slot = 0; slot < enemies.count; slot++) {
        if (enemies.uid[slot] === uid) return foeHeightSu(world, slot)
      }
      for (let index = 0; index < count; index++) {
        if (uids[index] === uid) return heights[index]
      }
      return undefined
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
