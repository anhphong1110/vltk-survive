import { describe, expect, test } from 'vitest'
import { circlesTouch } from '../../src/sim/arena'
import { spawnEnemy, type Enemy } from '../../src/sim/enemies'
import { ARENA, stepWorld, type World } from '../../src/sim/world'
import { IDLE, newWorld, quietWorld, run } from './setup'

function crowd(world: World, count: number, x: number, y: number): Enemy[] {
  return Array.from({ length: count }, () => {
    const enemy = spawnEnemy(world, 'chumTinh', x, y)!
    enemy.hp = 1_000_000
    enemy.damage = 0
    return enemy
  })
}

function closestPair(enemies: Enemy[]): number {
  let closest = Number.POSITIVE_INFINITY
  for (const a of enemies) {
    for (const b of enemies) {
      if (a !== b) closest = Math.min(closest, Math.hypot(a.x - b.x, a.y - b.y))
    }
  }
  return closest
}

describe('quái đẩy nhau', () => {
  test('quái chồng khít lên nhau thì giãn ra từ từ', () => {
    const world = quietWorld()
    const enemies = crowd(world, 2, 100, 100)
    stepWorld(world, IDLE)
    expect(closestPair(enemies)).toBeGreaterThan(0)
    expect(closestPair(enemies)).toBeLessThan(enemies[0].radius)
    run(world, 0.5)
    expect(closestPair(enemies)).toBeGreaterThan(enemies[0].radius)
  })

  test('đám đông vẫn tới được nhân vật mà không dồn vào một điểm', () => {
    const world = quietWorld()
    const enemies = crowd(world, 12, world.hero.x + 200, world.hero.y)
    run(world, 8)
    expect(enemies.filter((enemy) => circlesTouch(enemy, world.hero)).length).toBeGreaterThanOrEqual(4)
    expect(closestPair(enemies)).toBeGreaterThan(5)
    for (const enemy of enemies) {
      expect(Math.hypot(enemy.x - world.hero.x, enemy.y - world.hero.y)).toBeLessThan(60)
    }
  })

  test('không bị đẩy ra khỏi sân', () => {
    const world = quietWorld()
    const enemies = [...crowd(world, 20, 0, 0), ...crowd(world, 20, ARENA.w, ARENA.h)]
    for (let step = 0; step < 120; step++) {
      stepWorld(world, IDLE)
      for (const { x, y } of enemies) {
        expect(x).toBeGreaterThanOrEqual(0)
        expect(x).toBeLessThanOrEqual(ARENA.w)
        expect(y).toBeGreaterThanOrEqual(0)
        expect(y).toBeLessThanOrEqual(ARENA.h)
      }
    }
  })

  test('cùng seed cho cùng vị trí', () => {
    const positions = () => {
      const world = newWorld(3, 7)
      run(world, 5)
      return world.enemies.map(({ x, y }) => [x, y])
    }
    expect(positions()).toEqual(positions())
  })
})
