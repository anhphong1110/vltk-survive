import { describe, expect, test } from 'vitest'
import { TRAI_CHU } from '../../../src/data/bosses'
import { BOSSES } from '../../../src/sim/bosses'
import type { Enemy } from '../../../src/sim/enemies'
import { stepWorld, type World } from '../../../src/sim/world'
import { IDLE, run } from '../setup'
import { bossOf, immortal, kill } from './bossArena'

describe('bạc trên màn boss', () => {
  function killAll(world: World, enemies: Enemy[]): void {
    world.coins.length = 0
    for (const enemy of enemies) kill(world, enemy)
  }

  function freshSpawns(world: World): Enemy[] {
    world.enemies = world.enemies.filter((enemy) => enemy.kind in BOSSES)
    const last = world.lastEnemyId
    world.spawnBudget = 8
    stepWorld(world, IDLE)
    return world.enemies.filter((enemy) => enemy.id > last && !(enemy.kind in BOSSES))
  }

  test('quái do boss gọi ra không rơi bạc', () => {
    const world = immortal(5)
    bossOf(world).attackIn = 0
    stepWorld(world, IDLE)
    run(world, TRAI_CHU.birthWarning)
    const brood = world.enemies.filter((enemy) => enemy.kind === 'thoPhi')
    expect(brood.length).toBeGreaterThan(0)

    killAll(world, brood)

    expect(world.coins).toHaveLength(0)
  })

  test('quái do boss gọi ra không cho kinh nghiệm', () => {
    const world = immortal(5)
    bossOf(world).attackIn = 0
    stepWorld(world, IDLE)
    run(world, TRAI_CHU.birthWarning)
    const brood = world.enemies.filter((enemy) => enemy.kind === 'thoPhi')
    expect(brood.length).toBeGreaterThan(0)
    const before = world.expGained

    killAll(world, brood)

    expect(brood.map((enemy) => enemy.exp)).toEqual(brood.map(() => 0))
    expect(world.expGained).toBe(before)
  })

  test.each([
    [59, true],
    [61, false],
  ])('quái thường sinh ở giây %i của màn boss rơi bạc: %s', (time, pays) => {
    const world = immortal(5)
    world.time = time
    const spawned = freshSpawns(world)
    expect(spawned.length).toBeGreaterThan(0)

    killAll(world, spawned)

    expect(world.coins.length > 0).toBe(pays)
  })

  test('quái sinh trước giây 60 vẫn rơi bạc khi chết muộn', () => {
    const world = immortal(5)
    const spawned = freshSpawns(world)
    world.time = 90

    killAll(world, spawned)

    expect(world.coins).toHaveLength(spawned.length)
  })

  test('màn thường sau giây 60 vẫn rơi bạc', () => {
    const world = immortal(19)
    world.time = 61
    world.spawnBudget = 8
    stepWorld(world, IDLE)

    killAll(world, [...world.enemies])

    expect(world.coins.length).toBeGreaterThan(0)
  })

  test('boss vẫn rơi bạc của mình sau giây 60', () => {
    const world = immortal(5)
    world.time = 90
    const boss = bossOf(world)

    killAll(world, [boss])

    expect(world.coins.map((coin) => coin.value)).toEqual([BOSSES.traiChu.coins])
  })
})
