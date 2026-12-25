import { describe, expect, test } from 'vitest'
import { SONG_SU } from '../../../src/data/bosses'
import { spawnArea } from '../../../src/sim/areas'
import { dragInward } from '../../../src/sim/behaviors/pull'
import { knockback } from '../../../src/sim/combat'
import { spawnEnemy, type Enemy } from '../../../src/sim/enemies'
import { applyStatus } from '../../../src/sim/statuses'
import { spawnTelegraph } from '../../../src/sim/telegraphs'
import { ARENA, STEP, stepWorld, viewRect, waveDef, type World } from '../../../src/sim/world'
import { IDLE, run } from '../setup'
import { arena, bossOf, bossesOf, immortal, kill } from './bossArena'

const BOSS_WAVES = [5, 10, 15, 20]

function strikeWithHeroArea(world: World, target: Enemy): void {
  spawnArea(world, { owner: 'hero', x: target.x, y: target.y, radius: 80, damage: 10, remaining: STEP, interval: 1 })
}

describe('boss xuất hiện', () => {
  test.each([
    [5, 'traiChu', 1],
    [10, 'hoaDangNuong', 1],
    [15, 'songSu', 2],
    [20, 'voDienTongSu', 1],
  ] as const)('màn %i có %s ngoài tầm nhìn ngay từ đầu', (wave, id, count) => {
    const world = arena(wave)
    const view = viewRect(world.hero)

    expect(bossesOf(world).map((boss) => boss.kind)).toEqual(Array(count).fill(id))
    for (const { x, y, radius } of bossesOf(world)) {
      const seen = x + radius > view.x && x - radius < view.x + view.w && y + radius > view.y && y - radius < view.y + view.h
      expect(seen).toBe(false)
      expect(radius).toBeGreaterThanOrEqual(24)
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x).toBeLessThanOrEqual(ARENA.w)
      expect(y).toBeGreaterThanOrEqual(0)
      expect(y).toBeLessThanOrEqual(ARENA.h)
    }
  })

  test('boss vẫn xuất hiện khi sân đã đủ 300 quái, còn quái thường thì không', () => {
    const world = arena(1)
    while (spawnEnemy(world, 'thoPhi', 10, 10));

    expect(world.enemies).toHaveLength(300)
    expect(spawnEnemy(world, 'thoPhi', 10, 10)).toBeNull()
  })

  test('màn boss sinh quái thường chậm hơn', () => {
    expect(waveDef(5).spawnRate).toBeLessThan(waveDef(4).spawnRate / 2)
  })
})

describe('kết thúc màn boss', () => {
  test.each(BOSS_WAVES)('màn %i không tính giờ, boss chết mới qua', (wave) => {
    const world = immortal(wave)
    run(world, 90)
    expect(world.status).toBe('fighting')
    for (const boss of bossesOf(world)) kill(world, boss)
    stepWorld(world, IDLE)

    expect(world.status).toBe('cleared')
  })

  test('Song Đao Huynh Đệ chỉ cleared khi cả hai chết', () => {
    const world = arena(15)
    const [first, second] = bossesOf(world)
    kill(world, first)
    run(world, 0.1)
    expect(world.status).toBe('fighting')
    kill(world, second)
    stepWorld(world, IDLE)

    expect(world.status).toBe('cleared')
  })

  test.each(BOSS_WAVES)('màn %i: boss và nhân vật chết cùng bước thì cleared', (wave) => {
    const world = arena(wave)
    world.time = SONG_SU.period / 2
    world.hero.hp = 1
    const bosses = bossesOf(world)
    const last = bosses.pop()!
    for (const boss of bosses) kill(world, boss)
    stepWorld(world, IDLE)
    Object.assign(last, { x: world.hero.x, y: world.hero.y, hp: 1, contactCooldown: 0 })
    strikeWithHeroArea(world, last)
    stepWorld(world, IDLE)

    expect(world.events.map((event) => event.type)).toContain('heroHit')
    expect(last.dead).toBe(true)
    expect(world.status).toBe('cleared')
    expect(world.hero.hp).toBe(world.hero.maxHp)
  })

  test('một sư tử còn sống mà nhân vật chết thì thua', () => {
    const world = arena(15)
    world.time = SONG_SU.period / 2
    world.hero.hp = 1
    const [first, second] = bossesOf(world)
    Object.assign(second, { x: world.hero.x, y: world.hero.y, contactCooldown: 0 })
    first.hp = 1
    strikeWithHeroArea(world, first)
    Object.assign(first, { x: 0, y: 0 })
    stepWorld(world, IDLE)

    expect(world.status).toBe('dead')
  })

  test('boss chết thì không còn gì của nó treo trên sân', () => {
    const world = immortal(20)
    const boss = bossOf(world)
    run(world, 6)
    spawnTelegraph(world, { shape: 'circle', x: 0, y: 0, size: 40, duration: 1, damage: 5, attacker: boss })
    spawnArea(world, { owner: 'enemy', x: 0, y: 0, radius: 40, damage: 5, remaining: 3, interval: 0.5 })
    kill(world, boss)
    stepWorld(world, IDLE)

    expect(world.status).toBe('cleared')
    expect(world.telegraphs).toEqual([])
    expect(world.shots.filter((shot) => shot.owner === 'enemy')).toEqual([])
    expect(world.areas.filter((area) => area.owner === 'enemy')).toEqual([])
  })
})

describe('boss chịu hiệu ứng', () => {
  test.each(BOSS_WAVES)('màn %i: không bị đẩy lùi hay hút', (wave) => {
    const world = arena(wave)
    const boss = bossOf(world)
    const start = { x: boss.x, y: boss.y }
    world.grid.rebuild(world.enemies)
    knockback(world, boss)
    spawnArea(world, { owner: 'hero', x: boss.x + 30, y: boss.y, radius: 80, damage: 0, remaining: 1, interval: 1, pull: true })
    dragInward(world, world.areas[0])

    expect({ x: boss.x, y: boss.y }).toEqual(start)
  })

  test.each([
    [0.4, 0.7],
    [0.8, 0.7],
    [0.1, 0.9],
  ])('làm chậm %f chỉ còn tốc độ %f', (power, pace) => {
    const boss = bossOf(arena(5))
    applyStatus(boss, 'slow', power)

    expect(boss.slowFactor).toBeCloseTo(pace)
  })
})
