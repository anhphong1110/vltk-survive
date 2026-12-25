import { describe, expect, test } from 'vitest'
import { SONG_SU } from '../../../src/data/bosses'
import { ARENA, STEP, stepWorld, type World } from '../../../src/sim/world'
import { IDLE, run } from '../setup'
import { bossesOf, immortal, kill, lost, watch } from './bossArena'

describe('Song Đao Huynh Đệ', () => {
  function ambush(heroX = ARENA.w / 2, heroY = ARENA.h / 2) {
    const world = immortal(15)
    Object.assign(world.hero, { x: heroX, y: heroY })
    watch(world, 3, () => undefined)
    return world
  }

  test('không trúng đòn nào trong lúc sư tử nhảy vào vị trí', () => {
    const world = immortal(15)
    let hits = 0
    watch(world, 30, () => {
      if (world.time % SONG_SU.period >= SONG_SU.gather - STEP) return
      hits += world.events.filter((event) => event.type === 'heroHit').length
    })

    expect(hits).toBe(0)
  })

  function warned(world: World) {
    for (let step = 0; step < 600 && world.telegraphs.length === 0; step++) stepWorld(world, IDLE)
    return world.telegraphs
  }

  test.each([
    ['giữa sân', 480, 270],
    ['góc sân', 20, 20],
    ['sát tường phải', 950, 270],
  ])('hai sư tử cùng báo hai đường húc chéo nhau qua người chơi ở %s', (_, x, y) => {
    const world = immortal(15)
    Object.assign(world.hero, { x, y })
    const lines = warned(world)

    expect(lines.map((line) => line.shape)).toEqual(['line', 'line'])
    expect(Math.abs(Math.sin(lines[0].angle - lines[1].angle))).toBeGreaterThan(0.5)
    for (const line of lines) {
      expect(line.total).toBeGreaterThanOrEqual(0.7)
      const bearing = Math.atan2(world.hero.y - line.y, world.hero.x - line.x)
      expect(Math.cos(bearing - line.angle)).toBeCloseTo(1)
      expect(line.size).toBeGreaterThan(Math.hypot(world.hero.x - line.x, world.hero.y - line.y))
    }
  })

  test('ở giữa sân hai đường đều chéo 45 độ', () => {
    for (const { angle } of warned(immortal(15))) {
      expect(Math.abs(Math.cos(angle))).toBeCloseTo(Math.SQRT1_2, 1)
    }
  })

  test('húc trúng người chơi đứng yên và lặp lại', () => {
    const world = ambush()
    const afterFirst = lost(world)
    run(world, 4.5)

    expect(afterFirst).toBeGreaterThan(0)
    expect(lost(world)).toBeGreaterThan(afterFirst)
  })

  test('còn một con thì vẫn húc, con chết mất đường báo', () => {
    const world = immortal(15)
    warned(world)
    const [first] = bossesOf(world)
    kill(world, first)
    stepWorld(world, IDLE)
    expect(world.telegraphs).toHaveLength(1)
    run(world, 2.5)

    expect(warned(world)).toHaveLength(1)
  })
})
