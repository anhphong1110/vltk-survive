import { describe, expect, test } from 'vitest'
import { TRAI_CHU } from '../../../src/data/bosses'
import { spawnBoss } from '../../../src/sim/enemies'
import { STEP, stepWorld, type World } from '../../../src/sim/world'
import { IDLE, run } from '../setup'
import { bossOf, immortal, kill, watch } from './bossArena'

describe('Trại Chủ Hắc Lâm', () => {
  const brood = (world: World) => world.enemies.filter((enemy) => enemy.kind === 'thoPhi')

  test('đẻ chum con, dừng ở 20 con, chết bớt thì đẻ bù', () => {
    const world = immortal(5)
    let most = 0
    run(world, 4)
    expect(brood(world).length).toBeGreaterThan(0)
    watch(world, 56, () => (most = Math.max(most, brood(world).length)))

    expect(most).toBe(20)
    for (const chief of brood(world).slice(0, 5)) kill(world, chief)
    run(world, 8)
    expect(brood(world)).toHaveLength(20)
  })

  test('dấu sinh hiện trước, chum con ra đúng chỗ đó sau', () => {
    const world = immortal(5)
    bossOf(world).attackIn = 0
    stepWorld(world, IDLE)
    const marks = world.births.map(({ x, y }) => ({ x, y }))

    expect(marks).toHaveLength(TRAI_CHU.broodSize)
    expect(world.telegraphs).toHaveLength(0)
    run(world, TRAI_CHU.birthWarning - STEP)
    expect(brood(world)).toHaveLength(0)

    stepWorld(world, IDLE)

    expect(world.births).toHaveLength(0)
    expect(brood(world)).toHaveLength(marks.length)
    expect(world.events.filter((event) => event.type === 'birth')).toHaveLength(marks.length)
    brood(world).forEach((chief, index) => expect(Math.hypot(chief.x - marks[index].x, chief.y - marks[index].y)).toBeLessThan(2))
  })

  test('chum đang chờ sinh cũng tính vào giới hạn 20', () => {
    const world = immortal(5)
    for (let step = 0; step < 15; step++) {
      bossOf(world).attackIn = 0
      stepWorld(world, IDLE)
    }

    expect(world.births).toHaveLength(TRAI_CHU.broodLimit)
  })

  test('Trại Chủ chết thì lâu la đang chờ sinh bị huỷ', () => {
    const world = immortal(5)
    const parent = bossOf(world)
    spawnBoss(world, 'traiChu', 20, 20)
    parent.attackIn = 0
    stepWorld(world, IDLE)
    expect(world.births.length).toBeGreaterThan(0)

    kill(world, parent)
    run(world, 1)

    expect(world.status).toBe('fighting')
    expect(world.births).toHaveLength(0)
    expect(brood(world)).toHaveLength(0)
  })

  test('chum con không hiện đè lên người chơi', () => {
    const world = immortal(5)
    const boss = bossOf(world)
    Object.assign(boss, { x: world.hero.x + 40, y: world.hero.y, attackIn: 0 })
    stepWorld(world, IDLE)
    run(world, TRAI_CHU.birthWarning)

    expect(brood(world).length).toBeGreaterThan(0)
    for (const chief of brood(world)) {
      expect(Math.hypot(chief.x - world.hero.x, chief.y - world.hero.y)).toBeGreaterThan(chief.radius + world.hero.radius + 20)
    }
  })
})
