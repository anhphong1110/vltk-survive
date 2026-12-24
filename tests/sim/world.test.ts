import { describe, expect, test } from 'vitest'
import { damageHero } from '../../src/sim/combat'
import { spawnEnemy } from '../../src/sim/enemies'
import { ARENA, STEP, stepWorld, viewRect, waveDef, type Input, type World } from '../../src/sim/world'
import { IDLE, newWorld, quietWorld, run } from './setup'

const RIGHT: Input = { x: 1, y: 0, dash: false }
const DASH: Input = { x: 0, y: 0, dash: true }

function wanderingInput(step: number): Input {
  const phase = Math.floor(step / 90) % 4
  return { x: ([1, 0, -1, 0] as const)[phase], y: ([0, 1, 0, -1] as const)[phase], dash: step % 200 === 0 }
}

function snapshot(world: World): string {
  const { time, hero, enemies, shots, areas, coins, collected, status } = world
  return JSON.stringify({ time, hero, enemies, shots, areas, coins, collected, status })
}

describe('di chuyển', () => {
  test('đi chéo cùng tốc độ với đi thẳng', () => {
    const straight = quietWorld()
    const diagonal = quietWorld()
    const { x, y } = straight.hero
    run(straight, 0.5, RIGHT)
    run(diagonal, 0.5, { x: 1, y: 1, dash: false })
    const straightDistance = Math.hypot(straight.hero.x - x, straight.hero.y - y)
    expect(straightDistance).toBeCloseTo(straight.build.stats.speed * 0.5)
    expect(Math.hypot(diagonal.hero.x - x, diagonal.hero.y - y)).toBeCloseTo(straightDistance)
  })

  test.each([
    [{ x: -1, y: -1, dash: false }],
    [{ x: 1, y: 1, dash: false }],
  ] as const)('nhân vật không ra khỏi sân %j', (input) => {
    const world = quietWorld()
    run(world, 10, input)
    expect(world.hero.x).toBeGreaterThanOrEqual(0)
    expect(world.hero.x).toBeLessThanOrEqual(ARENA.w)
    expect(world.hero.y).toBeGreaterThanOrEqual(0)
    expect(world.hero.y).toBeLessThanOrEqual(ARENA.h)
  })
})

describe('khinh công', () => {
  test('lướt kéo dài 0,2 giây rồi trở lại tốc độ thường', () => {
    const world = quietWorld()
    const start = world.hero.x
    stepWorld(world, { x: 1, y: 0, dash: true })
    run(world, 0.2 - STEP, IDLE)
    const dashed = world.hero.x - start
    expect(dashed).toBeGreaterThan(world.build.stats.speed * 0.2 * 2)
    run(world, 0.1)
    expect(world.hero.x - start).toBeCloseTo(dashed)
  })

  test('không nhận sát thương khi đang lướt, hết lướt thì nhận', () => {
    const world = quietWorld()
    stepWorld(world, DASH)
    damageHero(world, 50, null)
    expect(world.hero.hp).toBe(world.hero.maxHp)
    run(world, 0.2)
    damageHero(world, 50, null)
    expect(world.hero.hp).toBeLessThan(world.hero.maxHp)
  })

  test('bấm lại trước 3 giây không có tác dụng', () => {
    const world = quietWorld()
    stepWorld(world, DASH)
    run(world, 2.8)
    const before = world.hero.y
    stepWorld(world, DASH)
    expect(world.hero.y).toBe(before)
    run(world, 0.2)
    stepWorld(world, DASH)
    expect(world.hero.y).not.toBe(before)
  })

  test('lướt không kèm hướng thì theo hướng đi cuối', () => {
    const world = quietWorld()
    run(world, 0.1, { x: -1, y: 0, dash: false })
    const { x, y } = world.hero
    stepWorld(world, DASH)
    expect(world.hero.x).toBeLessThan(x)
    expect(world.hero.y).toBe(y)
  })
})

describe('sinh quái', () => {
  test('quái sinh ngoài tầm nhìn, trong sân, cách nhân vật ít nhất 140 px suốt 60 giây', () => {
    const world = newWorld(7)
    world.hero.hp = Number.MAX_SAFE_INTEGER
    const seen = new Set<number>()
    const kinds = new Set<string>()
    for (let step = 0; step < 3599; step++) {
      stepWorld(world, wanderingInput(step))
      const view = viewRect(world.hero)
      for (const enemy of world.enemies) {
        if (seen.has(enemy.id)) continue
        seen.add(enemy.id)
        kinds.add(enemy.kind)
        const travelled = enemy.speed * STEP * 2
        expect(Math.hypot(enemy.x - world.hero.x, enemy.y - world.hero.y)).toBeGreaterThanOrEqual(140)
        expect(enemy.x).toBeGreaterThanOrEqual(0)
        expect(enemy.x).toBeLessThanOrEqual(ARENA.w)
        expect(enemy.y).toBeGreaterThanOrEqual(0)
        expect(enemy.y).toBeLessThanOrEqual(ARENA.h)
        const insideView =
          enemy.x > view.x + travelled &&
          enemy.x < view.x + view.w - travelled &&
          enemy.y > view.y + travelled &&
          enemy.y < view.y + view.h - travelled
        expect(insideView).toBe(false)
      }
    }
    expect([...kinds].sort()).toEqual(['chumTinh', 'denLongMa', 'roiGiay', 'suTuDa'])
    expect(seen.size).toBeGreaterThan(200)
  })

  test('không vượt quá 300 quái', () => {
    const world = newWorld(19)
    world.hero.hp = Number.MAX_SAFE_INTEGER
    let most = 0
    for (let step = 0; step < 3599; step++) {
      stepWorld(world, IDLE)
      most = Math.max(most, world.enemies.length)
    }
    expect(most).toBe(300)
  })
})

describe('kết thúc màn', () => {
  test('hết giờ thì cleared, bạc trên sân được cộng đủ, máu hồi đầy', () => {
    const world = quietWorld()
    world.hero.hp = 1
    world.coins.push(
      world.pools.coins.take({ x: 0, y: 0, value: 3, flying: false, collected: false }),
      world.pools.coins.take({ x: ARENA.w, y: ARENA.h, value: 4, flying: false, collected: false }),
    )
    run(world, 30 - STEP)
    expect(world.status).toBe('fighting')
    stepWorld(world, IDLE)
    expect(world.status).toBe('cleared')
    expect(world.collected).toBe(7)
    expect(world.coins).toHaveLength(0)
    expect(world.hero.hp).toBe(world.hero.maxHp)
  })

  test('máu về 0 thì dead và trận dừng lại', () => {
    const world = quietWorld()
    damageHero(world, 100000, null)
    expect(world.status).toBe('dead')
    expect(world.hero.hp).toBe(0)
    const { time } = world
    stepWorld(world, RIGHT)
    expect(world.time).toBe(time)
    expect(world.events).toEqual([])
  })

  test('màn boss không tính giờ', () => {
    const world = quietWorld(5)
    world.hero.hp = world.hero.maxHp = Number.MAX_SAFE_INTEGER
    run(world, 3)
    for (const enemy of world.enemies) enemy.hp = Number.MAX_SAFE_INTEGER
    run(world, 117)
    expect(world.status).toBe('fighting')
  })
})

describe('tất định', () => {
  function play(seed: number): string {
    const world = newWorld(8, seed)
    world.hero.hp = Number.MAX_SAFE_INTEGER
    for (let step = 0; step < 1800; step++) {
      spawnSometimes(world, step)
      stepWorld(world, wanderingInput(step))
    }
    return snapshot(world)
  }

  function spawnSometimes(world: World, step: number): void {
    if (step % 100 === 0) spawnEnemy(world, 'chumTinh', world.hero.x + 30, world.hero.y)
  }

  test('cùng seed và cùng lệnh cho cùng kết quả sau 1.800 bước', () => {
    expect(play(7)).toBe(play(7))
    expect(play(7)).not.toBe(play(8))
  })
})

describe('màn', () => {
  test('thời lượng, boss và cảnh theo số màn', () => {
    const waves = Array.from({ length: 20 }, (_, index) => waveDef(index + 1))
    expect(waves.map((wave) => wave.duration)).toEqual([
      30, 35, 40, 45, null, 55, 60, 60, 60, null, 60, 60, 60, 60, null, 60, 60, 60, 60, null,
    ])
    expect(waves.flatMap((wave) => wave.boss ?? [])).toEqual(['chumTo', 'hoaDangNuong', 'songSu', 'voDienTongSu'])
    expect([1, 7, 8, 14, 15, 20].map((wave) => waveDef(wave).scene)).toEqual([
      'trucLam', 'trucLam', 'coTran', 'coTran', 'tuyetSon', 'tuyetSon',
    ])
  })
})

describe('tầm nhìn', () => {
  test.each([
    [{ x: 480, y: 270 }, { x: 160, y: 90, w: 640, h: 360 }],
    [{ x: 5, y: 535 }, { x: 0, y: 180, w: 640, h: 360 }],
  ])('tầm nhìn quanh %j bị kẹp trong sân', (hero, view) => {
    expect(viewRect(hero)).toEqual(view)
  })
})
