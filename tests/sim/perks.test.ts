import { describe, expect, test } from 'vitest'
import type { PerkId } from '../../src/data/perks'
import { waveDef } from '../../src/data/waves'
import { stepWorld, type World } from '../../src/sim/world'
import { armedWorld, damageDone, dummy, record } from './arena'
import { IDLE, run } from './setup'

function perkedWorld(skillId: string, perk: PerkId, level: number): World {
  const world = armedWorld({ character: 'truongCo', skills: [[skillId]], neigong: null })
  world.build.perks = { [perk]: level }
  return world
}

describe('Dư Âm', () => {
  test('cấp 1 đánh thêm 0.4 lần sau 0.35 giây', () => {
    const world = perkedWorld('loiTrong', 'duAm', 1)
    const enemy = dummy(world, 60, 0)
    stepWorld(world, IDLE)
    run(world, 0.33)
    expect(damageDone([enemy])).toBeCloseTo(16)

    const events = record(world, 0.05)
    expect(damageDone([enemy])).toBeCloseTo(16 * 1.4)
    expect(events.filter((event) => event.type === 'cast')).toMatchObject([{ skillId: 'loiTrong' }])
  })

  test('cấp 5 dội hai lần', () => {
    const world = perkedWorld('loiTrong', 'duAm', 5)
    const enemy = dummy(world, 60, 0)
    stepWorld(world, IDLE)
    run(world, 0.5)
    expect(damageDone([enemy])).toBeCloseTo(16 * 1.8)

    run(world, 0.5)
    expect(damageDone([enemy])).toBeCloseTo(16 * 2.6)
  })

  test('dội tại chỗ nhân vật đang đứng lúc dội', () => {
    const world = perkedWorld('loiTrong', 'duAm', 1)
    const far = dummy(world, 180, 0)
    stepWorld(world, IDLE)
    world.hero.x += 100
    run(world, 0.4)

    expect(damageDone([far])).toBeCloseTo(16 * 0.4)
  })

  test('hết màn khi tiếng dội còn chờ thì không đánh tiếp', () => {
    const world = perkedWorld('loiTrong', 'duAm', 1)
    const enemy = dummy(world, 60, 0)
    world.time = waveDef(1).duration! - 0.1
    run(world, 0.5)

    expect(world.status).toBe('cleared')
    expect(world.echoes).toEqual([])
    expect(damageDone([enemy])).toBeCloseTo(16)
  })
})

describe('Dẫn Lôi', () => {
  test.each([
    [7, 1],
    [10, 5],
  ])('Thiên Lôi Chấn Nhạc cấp %i thêm sét mạnh hơn không có, quái chỉ bị đẩy một lần', (skillLevel, perkLevel) => {
    const strike = (perks: World['build']['perks']) => {
      const world = armedWorld({ character: 'truongCo', skills: [['tranPhu', skillLevel]], neigong: null })
      world.build.perks = perks
      const enemy = dummy(world, -50, 0)
      const start = enemy.x
      stepWorld(world, { ...IDLE, aim: { x: world.hero.x - 100, y: world.hero.y } })
      return { damage: damageDone([enemy]), pushed: start - enemy.x }
    }
    const perked = strike({ danLoi: perkLevel })

    expect(perked.damage).toBeGreaterThan(strike({}).damage)
    expect(perked.pushed).toBeCloseTo(40)
  })

  test('cấp 2 đánh thêm hai quái gần nhất, không gọi thêm Dẫn Lôi', () => {
    const world = perkedWorld('tranPhu', 'danLoi', 2)
    const near = [dummy(world, 0, 100), dummy(world, 0, -105)]
    const third = dummy(world, 115, 0)
    const beyond = dummy(world, -150, 0)
    stepWorld(world, { ...IDLE, aim: { x: world.hero.x, y: world.hero.y } })

    for (const enemy of near) expect(damageDone([enemy])).toBeCloseTo(28 * 0.45)
    expect(damageDone([third, beyond])).toBe(0)
    expect(world.events.filter((event) => event.type === 'skyBolt')).toEqual(
      near.map(({ x, y, kind }) => ({ type: 'skyBolt', x, y, kind })),
    )
  })
})
