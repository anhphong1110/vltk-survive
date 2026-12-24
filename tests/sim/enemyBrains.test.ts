import { describe, expect, test } from 'vitest'
import { spawnEnemy, type Enemy, type EnemyKind } from '../../src/sim/enemies'
import { damageEnemy } from '../../src/sim/combat'
import { spawnEnemies } from '../../src/sim/spawner'
import { spawnTelegraph } from '../../src/sim/telegraphs'
import { STEP, stepWorld, type Telegraph, type World } from '../../src/sim/world'
import { IDLE, newWorld, quietWorld, run } from './setup'

function foe(world: World, kind: EnemyKind, dx: number, dy = 0): Enemy {
  const enemy = spawnEnemy(world, kind, world.hero.x + dx, world.hero.y + dy)!
  enemy.element = 'kim'
  return enemy
}

function bare(): World {
  const world = quietWorld()
  world.build.stats.armor = 0
  world.build.neigong = null
  return world
}

const gap = (world: World, enemy: Enemy) => Math.hypot(enemy.x - world.hero.x, enemy.y - world.hero.y)
const lost = (world: World) => world.hero.maxHp - world.hero.hp
const kill = (world: World, enemy: Enemy) => damageEnemy(world, enemy, enemy.hp, false)

function until(world: World, condition: () => boolean, limit = 10): number {
  let steps = 0
  while (!condition()) {
    if (steps++ > limit / STEP) throw new Error('condition never met')
    stepWorld(world, IDLE)
  }
  return steps * STEP
}

function warned(world: World): Telegraph {
  until(world, () => world.telegraphs.length > 0)
  const [telegraph] = world.telegraphs
  expect(telegraph.total).toBeGreaterThanOrEqual(0.7)
  return telegraph
}

function reuse(world: World, dead: Enemy, kind: EnemyKind, dx: number): Enemy {
  stepWorld(world, IDLE)
  const next = foe(world, kind, dx)
  expect(next).toBe(dead)
  return next
}

describe('đèn lồng ma', () => {
  test('tiến lại khi xa, lùi khi gần', () => {
    const world = bare()
    const far = foe(world, 'denLongMa', 300)
    const close = foe(world, 'denLongMa', -40)
    run(world, 6)

    for (const lantern of [far, close]) {
      expect(gap(world, lantern)).toBeGreaterThanOrEqual(115)
      expect(gap(world, lantern)).toBeLessThanOrEqual(165)
    }
  })

  test('bắn đạn chậm trúng người chơi', () => {
    const world = bare()
    foe(world, 'denLongMa', 140)
    stepWorld(world, IDLE)

    expect(world.shots).toHaveLength(1)
    expect(world.shots[0].owner).toBe('enemy')
    expect(Math.hypot(world.shots[0].vx, world.shots[0].vy)).toBeLessThan(150)
    run(world, 1.5)
    expect(lost(world)).toBeGreaterThan(0)
  })

  test('lướt thì đạn không gây sát thương', () => {
    const world = bare()
    foe(world, 'denLongMa', 140)
    stepWorld(world, IDLE)
    const [shot] = world.shots
    Object.assign(shot, { x: world.hero.x, y: world.hero.y, vx: 0, vy: 0 })
    world.hero.dashTime = 0.2
    stepWorld(world, IDLE)

    expect(lost(world)).toBe(0)
  })

  test('phản đòn trúng đúng đèn đã bắn', () => {
    const world = bare()
    world.build.neigong = 'phanDon'
    const lantern = foe(world, 'denLongMa', 140)
    run(world, 1.6)

    expect(lantern.hp).toBeLessThan(lantern.maxHp)
  })

  test('đạn của đèn đã chết không phản sang quái dùng lại chỗ đó', () => {
    const world = bare()
    world.build.neigong = 'phanDon'
    const lantern = foe(world, 'denLongMa', 140)
    stepWorld(world, IDLE)
    kill(world, lantern)
    const next = reuse(world, lantern, 'chumTinh', 400)
    run(world, 1.6)

    expect(lost(world)).toBeGreaterThan(0)
    expect(next.hp).toBe(next.maxHp)
  })
})

describe('sư tử đá', () => {
  test('báo đường húc rồi mới húc, đứng yên trong lúc báo', () => {
    const world = bare()
    const lion = foe(world, 'suTuDa', 140)
    const warning = warned(world)
    const start = { x: lion.x, y: lion.y }

    expect(warning.shape).toBe('line')
    expect(Math.abs(warning.angle)).toBeCloseTo(Math.PI)
    run(world, 0.65)
    expect({ x: lion.x, y: lion.y }).toEqual(start)
    expect(lost(world)).toBe(0)
    until(world, () => lion.x !== start.x && lion.charge === null)
    expect(lost(world)).toBeGreaterThan(0)
    expect(lion.x).toBeCloseTo(warning.x - warning.size)
  })

  test('húc theo đường đã báo dù người chơi né và sư tử bị đẩy', () => {
    const world = bare()
    const lion = foe(world, 'suTuDa', 140)
    const warning = warned(world)
    world.hero.y += 80
    lion.y -= 40
    until(world, () => warning.remaining === 0)
    run(world, 0.2)

    expect(lion.x).toBeLessThan(warning.x)
    expect(lion.y).toBeCloseTo(warning.y)
    run(world, 0.6)
    expect(lost(world)).toBe(0)
  })

  test.each([
    [21, true],
    [23, false],
  ])('lệch %i px khỏi đường báo thì trúng: %s', (offset, hit) => {
    const world = bare()
    foe(world, 'suTuDa', 140)
    const warning = warned(world)
    world.hero.y += offset
    until(world, () => warning.remaining === 0)
    run(world, 0.8)

    expect(lost(world) > 0).toBe(hit)
  })

  test('một cú húc chỉ trúng một lần', () => {
    const world = bare()
    foe(world, 'suTuDa', 140)
    until(world, () => lost(world) > 0)
    const after = lost(world)
    run(world, 0.4)

    expect(lost(world)).toBe(after)
  })

  test.each([
    ['bình thường', 1],
    ['bị trói chậm', 0.2],
  ])('đường báo còn vẽ đầy ở mọi bước húc gây sát thương khi %s', (_, slowFactor) => {
    const world = bare()
    const lion = foe(world, 'suTuDa', 140)
    const warning = warned(world)
    lion.slowFactor = slowFactor
    lion.slowTime = 10
    world.hero.y += 80
    until(world, () => warning.remaining === 0)

    let steps = 0
    while (lion.charge) {
      expect(world.telegraphs).toEqual([warning])
      expect(warning.remaining).toBe(0)
      stepWorld(world, IDLE)
      steps++
    }

    expect(steps).toBeGreaterThan(30 / slowFactor)
    expect(world.telegraphs).toEqual([])
  })

  test('giết sư tử đang húc thì mất đường báo', () => {
    const world = bare()
    const lion = foe(world, 'suTuDa', 140)
    const warning = warned(world)
    until(world, () => warning.remaining === 0)
    run(world, 0.1)
    expect(world.telegraphs).toEqual([warning])
    kill(world, lion)
    stepWorld(world, IDLE)

    expect(world.telegraphs).toEqual([])
  })

  test('đường báo đang giữ không tự gây sát thương', () => {
    const world = bare()
    const lion = foe(world, 'chumTinh', 300)
    const { x, y } = world.hero
    spawnTelegraph(world, { shape: 'line', x, y, size: 100, duration: 0.8, damage: 50, attacker: lion, held: true })
    run(world, 2)

    expect(world.telegraphs).toHaveLength(1)
    expect(lost(world)).toBe(0)
  })

  test('giết sư tử thì mất cảnh báo, quái dùng lại chỗ đó không húc tiếp', () => {
    const world = bare()
    const lion = foe(world, 'suTuDa', 140)
    warned(world)
    kill(world, lion)
    const next = reuse(world, lion, 'suTuDa', 400)

    expect(world.telegraphs).toEqual([])
    const x = next.x
    stepWorld(world, IDLE)
    expect(x - next.x).toBeCloseTo(next.speed * STEP)
  })
})

describe('chuông nứt', () => {
  function cracked(dx: number) {
    const world = bare()
    const bell = foe(world, 'chuongNut', dx)
    bell.speed = 0
    kill(world, bell)
    return { world, bell, warning: world.telegraphs[0] }
  }

  test('chết thì báo vùng tròn rồi mới nổ', () => {
    const { world, warning } = cracked(40)

    expect(warning.shape).toBe('circle')
    expect(warning.total).toBeGreaterThanOrEqual(0.7)
    run(world, 0.65)
    expect(lost(world)).toBe(0)
    run(world, 0.3)
    expect(lost(world)).toBeGreaterThan(0)
    expect(world.telegraphs).toEqual([])
  })

  test.each([
    [9, true],
    [11, false],
  ])('cách mép vùng báo %i px thì trúng: %s', (beyond, hit) => {
    const { world, warning } = cracked(40)
    world.hero.x = warning.x - warning.size - beyond
    run(world, 1)

    expect(lost(world) > 0).toBe(hit)
  })

  test('khiên đỡ đòn nổ và không phản sang quái dùng lại chỗ chuông', () => {
    const { world, bell } = cracked(40)
    world.build.neigong = 'phanDon'
    const next = reuse(world, bell, 'chumTinh', 400)
    run(world, 1)

    expect(lost(world)).toBeGreaterThan(0)
    expect(next.hp).toBe(next.maxHp)
  })
})

describe('mõ gỗ', () => {
  function stride(world: World, enemy: Enemy): number {
    const x = enemy.x
    stepWorld(world, IDLE)
    return (x - enemy.x) / (enemy.speed * STEP)
  }

  function drummed(distance: number, drums = 1) {
    const world = bare()
    const runner = foe(world, 'chumTinh', 300)
    const beaters = Array.from({ length: drums }, (_, index) => {
      const drum = foe(world, 'moGo', 300, index === 0 ? distance : -distance)
      drum.speed = 0
      return drum
    })
    return { world, runner, beaters }
  }

  test('tăng tốc quái trong 90 px, không cộng dồn', () => {
    const one = drummed(85)
    const two = drummed(85, 2)
    const boost = stride(one.world, one.runner)
    const doubled = stride(two.world, two.runner)

    expect(boost).toBeGreaterThan(1.2)
    expect(doubled).toBeCloseTo(boost)
  })

  test('ngoài 90 px thì không tăng tốc', () => {
    const { world, runner } = drummed(95)

    expect(stride(world, runner)).toBeCloseTo(1)
  })

  test('cộng cùng làm chậm, mõ chết thì hết tác dụng', () => {
    const { world, runner, beaters } = drummed(60)
    const boost = stride(world, runner)
    runner.slowFactor = 0.5
    runner.slowTime = 5

    expect(stride(world, runner)).toBeCloseTo(boost * 0.5)
    kill(world, beaters[0])
    expect(stride(world, runner)).toBeCloseTo(0.5)
  })
})

describe('xuất hiện theo màn', () => {
  function kindsAt(wave: number): Map<EnemyKind, number> {
    const world = newWorld(wave)
    const seen = new Map<EnemyKind, number>()
    for (let draw = 0; draw < 1500; draw++) {
      world.spawnBudget = 1
      world.enemies.length = 0
      spawnEnemies(world)
      for (const { kind } of world.enemies) seen.set(kind as EnemyKind, (seen.get(kind as EnemyKind) ?? 0) + 1)
    }
    return seen
  }

  test.each<[number, EnemyKind[]]>([
    [2, ['chumTinh', 'roiGiay']],
    [3, ['chumTinh', 'roiGiay', 'denLongMa']],
    [6, ['chumTinh', 'roiGiay', 'denLongMa', 'suTuDa']],
    [8, ['chumTinh', 'roiGiay', 'denLongMa', 'suTuDa', 'chuongNut']],
    [11, ['chumTinh', 'roiGiay', 'denLongMa', 'suTuDa', 'chuongNut', 'moGo']],
  ])('màn %i có đúng các loại quái', (wave, kinds) => {
    const seen = kindsAt(wave)

    expect([...seen.keys()].sort()).toEqual([...kinds].sort())
    expect(Math.max(...seen.values())).toBe(seen.get('chumTinh'))
  })
})
