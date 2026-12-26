import { describe, expect, test } from 'vitest'
import { stepWorld, STEP, type Input, type World } from '../../src/sim/world'
import { armedWorld, damageDone, dummy } from './arena'
import { IDLE, run } from './setup'

const aimed = (world: World, dx: number, dy: number, input: Partial<Input> = {}): Input => ({
  ...IDLE,
  aim: { x: world.hero.x + dx, y: world.hero.y + dy },
  ...input,
})

const castsOf = (world: World) => world.events.filter((event) => event.type === 'cast')

const distanceFromHero = (world: World, { x, y }: { x: number; y: number }) => Math.hypot(x - world.hero.x, y - world.hero.y)

const atAngle = (degrees: number, distance: number) =>
  [Math.cos((degrees * Math.PI) / 180) * distance, Math.sin((degrees * Math.PI) / 180) * distance] as const

describe('hướng ngắm', () => {
  test('ban đầu ngắm xuống', () => {
    expect(armedWorld().hero.aim.dir).toEqual({ x: 0, y: 1 })
  })

  test('hướng luôn dài 1, đích là con trỏ', () => {
    const world = armedWorld()
    const input = aimed(world, 30, -40)
    stepWorld(world, input)

    expect(world.hero.aim.dir).toEqual({ x: 0.6, y: -0.8 })
    expect(world.hero.aim.target).toEqual(input.aim)
  })

  test('con trỏ trùng nhân vật thì giữ hướng cũ', () => {
    const world = armedWorld()
    stepWorld(world, aimed(world, -50, 0))
    stepWorld(world, aimed(world, 0, 0))

    expect(world.hero.aim.dir).toEqual({ x: -1, y: 0 })
    expect(world.hero.aim.target).toEqual({ x: world.hero.x, y: world.hero.y })
  })

  test('mất con trỏ thì giữ hướng, đích đi cùng nhân vật', () => {
    const world = armedWorld()
    stepWorld(world, aimed(world, -50, 20))
    const { dir } = world.hero.aim
    run(world, 0.5, { ...IDLE, x: 1 })

    expect(world.hero.aim.dir).toEqual(dir)
    expect(world.hero.aim.target.x - world.hero.x).toBeCloseTo(-50)
    expect(world.hero.aim.target.y - world.hero.y).toBeCloseTo(20)
  })

  test('lướt theo hướng chạy, không theo con trỏ', () => {
    const world = armedWorld()
    const start = world.hero.x
    stepWorld(world, aimed(world, -100, 0, { x: 1, dash: true }))

    expect(world.hero.x - start).toBeGreaterThan(world.build.stats.speed * STEP * 2)
    expect(world.hero.aim.dir.x).toBe(-1)
  })
})

describe('Thiên Tế Tấn Lôi', () => {
  const chain = () => armedWorld({ skills: [['lienLoi']], neigong: null })

  test('không đánh quái sau lưng dù đứng gần hơn', () => {
    const world = chain()
    const behind = dummy(world, -40, 0)
    const ahead = dummy(world, 100, 0)
    world.build.stats.range = 70
    stepWorld(world, aimed(world, 100, 0))

    expect(damageDone([ahead])).toBeGreaterThan(0)
    expect(damageDone([behind])).toBe(0)
  })

  test('đánh quái phía trước trước rồi mới nảy', () => {
    const world = chain()
    const behind = dummy(world, -40, 0)
    const ahead = dummy(world, 100, 0)
    stepWorld(world, aimed(world, 100, 0))

    expect(damageDone([behind])).toBeGreaterThan(0)
    expect(damageDone([ahead])).toBeGreaterThan(0)
    expect(castsOf(world)[0].points[0]).toEqual({ x: ahead.x, y: ahead.y, kind: ahead.kind })
  })

  test.each([
    [15, true],
    [40, false],
  ])('quái lệch %i độ: trúng là %s', (degrees, hit) => {
    const world = chain()
    const enemy = dummy(world, ...atAngle(degrees, 100))
    stepWorld(world, aimed(world, 100, 0))

    expect(damageDone([enemy]) > 0).toBe(hit)
  })

  test('thân quái lấn vào nón thì trúng dù tâm lệch 24 độ', () => {
    const world = chain()
    const enemy = dummy(world, ...atAngle(24, 100))
    enemy.radius = 12
    stepWorld(world, aimed(world, 100, 0))

    expect(damageDone([enemy])).toBeGreaterThan(0)
  })

  test('quái chạm người luôn tính là trong nón', () => {
    const world = chain()
    const touching = dummy(world, -15, 0)
    stepWorld(world, aimed(world, 100, 0))

    expect(damageDone([touching])).toBeGreaterThan(0)
  })

  test('nảy từ quái đầu sang quái ngoài nón', () => {
    const world = chain()
    const first = dummy(world, 80, 0)
    const second = dummy(world, 80, 90)
    stepWorld(world, aimed(world, 100, 0))

    expect(damageDone([first])).toBeGreaterThan(0)
    expect(damageDone([second])).toBeGreaterThan(0)
  })

  test('không có quái vẫn ra chiêu và hồi như thường', () => {
    const world = chain()
    world.build.stats.range = 150
    stepWorld(world, aimed(world, 0, -10))
    const casts = castsOf(world)

    expect(casts).toHaveLength(1)
    expect(casts[0].points).toHaveLength(1)
    expect(casts[0].points[0].x).toBeCloseTo(world.hero.x)
    expect(casts[0].points[0].y).toBeCloseTo(world.hero.y - 170 * 1.5)
    expect(world.cooldowns[0]).toBeGreaterThan(0)
  })
})

describe('Thiên Lôi Chấn Nhạc', () => {
  const talisman = (level = 1) => armedWorld({ skills: [['tranPhu', level]], neigong: null })

  test('rơi đúng con trỏ trong tầm', () => {
    const world = talisman()
    const input = aimed(world, -90, 60)
    stepWorld(world, input)

    expect(castsOf(world)[0].points).toEqual([input.aim])
  })

  test('con trỏ quá xa thì rơi ở hết tầm, đúng hướng', () => {
    const world = talisman()
    world.build.stats.range = 150
    stepWorld(world, aimed(world, 300, 400))
    const [point] = castsOf(world)[0].points

    expect(distanceFromHero(world, point)).toBeCloseTo((220 * 150) / 100)
    expect((point.x - world.hero.x) / (point.y - world.hero.y)).toBeCloseTo(0.75)
  })

  test('hai bùa: một ở con trỏ, một cách đúng bán kính', () => {
    const world = talisman(10)
    const input = aimed(world, 100, 0)
    stepWorld(world, input)
    const [first, second] = castsOf(world)[0].points

    expect(first).toEqual(input.aim)
    expect(Math.hypot(second.x - first.x, second.y - first.y)).toBeCloseTo(75)
  })
})

test.each(['loiTrong', 'thienKiep'])('%s vẫn ra khi không có quái', (id) => {
  const world = armedWorld({ skills: [[id]], neigong: null })
  stepWorld(world, IDLE)
  const [cast] = castsOf(world)

  expect(cast.points.length).toBeGreaterThan(0)
  expect(world.cooldowns[0]).toBeGreaterThan(0)
})

test('Nhiên Huyết không ra và không mất máu khi không có quái trong tầm', () => {
  const world = armedWorld({ skills: [['nhienHuyet']], neigong: null })
  stepWorld(world, IDLE)

  expect(castsOf(world)).toHaveLength(0)
  expect(world.hero.hp).toBe(world.hero.maxHp)
  expect(world.cooldowns[0]).toBe(0)
})
