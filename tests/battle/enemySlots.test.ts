import { describe, expect, test } from 'vitest'
import { slotOfEnemy } from '../../src/battle/draw/enemySlots.ts'
import { createWorldSnapshot } from '../../src/contracts/snapshot.ts'

const foes = (...uids: number[]) => {
  const world = createWorldSnapshot()
  world.enemies.count = uids.length
  world.enemies.uid.set(uids)
  return world
}

describe('slotOfEnemy', () => {
  test('finds a living foe', () => {
    expect(slotOfEnemy(foes(7, 9), 9)).toBe(1)
  })

  test('returns -1 for a dead foe, even while its old row lingers past the count', () => {
    const world = foes(7, 9)
    world.enemies.count = 1

    expect(slotOfEnemy(world, 9)).toBe(-1)
  })

  test('does not hand a reused slot to the foe that held it before', () => {
    const world = foes(7, 9)
    world.enemies.uid[0] = 12

    expect(slotOfEnemy(world, 7)).toBe(-1)
    expect(slotOfEnemy(world, 12)).toBe(0)
  })
})
