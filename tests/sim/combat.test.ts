import { describe, expect, test } from 'vitest'
import { spawnArea } from '../../src/sim/areas'
import { damageEnemy, damageHero } from '../../src/sim/combat'
import { spawnEnemy as trySpawnEnemy } from '../../src/sim/enemies'
import { spawnShot } from '../../src/sim/shots'
import { STEP, stepWorld, type SimEvent, type World } from '../../src/sim/world'
import { LINE_WIDTH } from '../../src/sim/telegraphs'
import type { Painter } from '../../src/view/painter'
import { drawTelegraphs } from '../../src/view/telegraphs'
import { IDLE, quietWorld, run } from './setup'

const spawnEnemy = (...args: Parameters<typeof trySpawnEnemy>) => trySpawnEnemy(...args)!

function collectEvents(world: World, seconds: number): SimEvent[] {
  const events: SimEvent[] = []
  for (let step = 0; step < Math.round(seconds / STEP); step++) {
    stepWorld(world, IDLE)
    events.push(...world.events)
  }
  return events
}

describe('quái', () => {
  test('chạy về phía nhân vật', () => {
    const world = quietWorld()
    const enemy = spawnEnemy(world, 'chumTinh', world.hero.x + 200, world.hero.y)
    run(world, 1)
    expect(enemy.x - world.hero.x).toBeCloseTo(200 - enemy.speed)
  })

  test('đánh chạm tối đa một lần mỗi 0,5 giây', () => {
    const world = quietWorld()
    spawnEnemy(world, 'chumTinh', world.hero.x, world.hero.y)
    const hits = collectEvents(world, 1.2).filter((event) => event.type === 'heroHit')
    expect(hits).toHaveLength(3)
  })

  test('giáp giảm sát thương', () => {
    const world = quietWorld()
    world.build.stats.armor = 20
    damageHero(world, 30, null)
    expect(world.hero.maxHp - world.hero.hp).toBe(15)
  })

  test('chết thì rơi bạc, báo sự kiện một lần và được tái sử dụng', () => {
    const world = quietWorld()
    const enemy = spawnEnemy(world, 'chumTinh', 100, 100)
    const { id } = enemy
    damageEnemy(world, enemy, enemy.hp, true)
    damageEnemy(world, enemy, 5, false)
    expect(world.events).toEqual([
      { type: 'enemyHit', x: 100, y: 100, amount: enemy.maxHp, crit: true },
      { type: 'enemyDeath', x: 100, y: 100, kind: 'chumTinh', element: enemy.element },
    ])
    expect(world.coins).toHaveLength(1)
    stepWorld(world, IDLE)
    expect(world.enemies).toHaveLength(0)
    const reused = spawnEnemy(world, 'roiGiay', 200, 200)
    expect(reused).toBe(enemy)
    expect(reused.id).not.toBe(id)
    expect(reused.dead).toBe(false)
    expect(reused.hp).toBe(reused.maxHp)
  })
})

describe('bạc', () => {
  test('bạc trong 60 px bay về nhân vật, xa hơn nằm yên', () => {
    const world = quietWorld()
    const { x, y } = world.hero
    for (const offset of [59, 61]) {
      world.coins.push(world.pools.coins.take({ x: x + offset, y, value: offset, flying: false, collected: false }))
    }
    const events = collectEvents(world, 1)
    expect(world.collected).toBe(59)
    expect(world.coins.map((coin) => coin.value)).toEqual([61])
    expect(events).toEqual([expect.objectContaining({ type: 'pickup', value: 59 })])
  })
})

describe('đạn', () => {
  const shot = { owner: 'hero', x: 100, y: 100, vx: 300, vy: 0, radius: 6, damage: 5, remaining: 1 } as const

  test('đạn của nhân vật trúng một quái rồi biến mất', () => {
    const world = quietWorld()
    const first = spawnEnemy(world, 'chumTinh', 140, 100)
    const second = spawnEnemy(world, 'chumTinh', 180, 100)
    spawnShot(world, shot)
    run(world, 0.5)
    expect(first.maxHp - first.hp).toBe(5)
    expect(second.hp).toBe(second.maxHp)
    expect(world.shots).toHaveLength(0)
  })

  test('đạn xuyên trúng thêm quái, mỗi con một lần', () => {
    const world = quietWorld()
    const enemies = [140, 180, 220].map((x) => spawnEnemy(world, 'chumTinh', x, 100))
    spawnShot(world, { ...shot, pierce: 1 })
    run(world, 0.6)
    expect(enemies.map((enemy) => enemy.maxHp - enemy.hp)).toEqual([5, 5, 0])
  })

  test('đạn có chiêu tính sát thương theo chiêu', () => {
    const world = quietWorld()
    const enemy = spawnEnemy(world, 'chumTinh', 120, 100)
    enemy.element = 'kim'
    world.build.stats.crit = 0
    spawnShot(world, { ...shot, skill: world.skills[0] })
    run(world, 0.2)
    expect(enemy.maxHp - enemy.hp).toBe(14)
  })

  test('đạn của địch trúng nhân vật, lướt thì xuyên qua', () => {
    const world = quietWorld()
    const { x, y } = world.hero
    const incoming = { ...shot, owner: 'enemy', x: x - 40, y } as const
    spawnShot(world, incoming)
    run(world, 0.3)
    expect(world.hero.hp).toBeLessThan(world.hero.maxHp)
    expect(world.shots).toHaveLength(0)

    const hp = world.hero.hp
    spawnShot(world, { ...incoming, x: world.hero.x, y: world.hero.y, vx: 0, remaining: 0.1 })
    stepWorld(world, { x: 0, y: 0, dash: true })
    run(world, 0.08)
    expect(world.hero.hp).toBe(hp)
  })

  test('đạn hết hạn thì biến mất và được tái sử dụng', () => {
    const world = quietWorld()
    const first = spawnShot(world, { ...shot, remaining: 0.1 })
    run(world, 0.1)
    expect(world.shots).toHaveLength(0)
    expect(spawnShot(world, shot)).toBe(first)
  })
})

describe('vùng sát thương', () => {
  const area = { owner: 'hero', x: 100, y: 100, radius: 50, damage: 3, remaining: 1, interval: 0.5 } as const

  test('đánh mọi quái trong vùng theo nhịp rồi hết hạn', () => {
    const world = quietWorld()
    const inside = [spawnEnemy(world, 'chumTinh', 100, 100), spawnEnemy(world, 'chumTinh', 130, 100)]
    const outside = spawnEnemy(world, 'chumTinh', 300, 100)
    for (const enemy of [...inside, outside]) enemy.speed = 0
    spawnArea(world, area)
    run(world, 2)
    expect(inside.map((enemy) => enemy.maxHp - enemy.hp)).toEqual([6, 6])
    expect(outside.hp).toBe(outside.maxHp)
    expect(world.areas).toHaveLength(0)
  })

  test('vùng của địch chỉ đánh nhân vật', () => {
    const world = quietWorld()
    const { x, y } = world.hero
    const enemy = spawnEnemy(world, 'chumTinh', x + 40, y)
    enemy.speed = 0
    spawnArea(world, { ...area, owner: 'enemy', x, y, remaining: 0, interval: Infinity })
    stepWorld(world, IDLE)
    expect(world.hero.hp).toBeLessThan(world.hero.maxHp)
    expect(enemy.hp).toBe(enemy.maxHp)
    expect(world.areas).toHaveLength(0)
  })
})

describe('vùng báo trước', () => {
  test('đường báo có viền đặc nằm trong đúng bề rộng gây sát thương', () => {
    const lines: { y: number; width: number; alpha: number }[] = []
    const painter = {
      line: (from: { y: number }, _to: unknown, width: number, _color: number, alpha = 1) =>
        lines.push({ y: from.y, width, alpha }),
    } as unknown as Painter
    drawTelegraphs(painter, [{ shape: 'line', x: 0, y: 0, size: 100, angle: 0, remaining: 0.4, total: 0.8 }])
    const edges = lines.filter(({ alpha, width }) => alpha === 1 && width < LINE_WIDTH)

    expect(edges.length).toBeGreaterThanOrEqual(2)
    expect(Math.max(...edges.map(({ y, width }) => Math.abs(y) + width / 2))).toBe(LINE_WIDTH / 2)
  })

  test('đếm ngược rồi biến mất', () => {
    const world = quietWorld()
    world.telegraphs.push({ shape: 'circle', x: 0, y: 0, size: 40, angle: 0, remaining: 0.7, total: 0.7 })
    run(world, 0.7 - STEP)
    expect(world.telegraphs).toHaveLength(1)
    stepWorld(world, IDLE)
    expect(world.telegraphs).toHaveLength(0)
  })
})
