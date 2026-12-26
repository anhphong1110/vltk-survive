import { describe, expect, test } from 'vitest'
import type { BuffId } from '../../src/data/buffs'
import { CHARACTERS } from '../../src/data/characters'
import { readySlot, type BuffLoadout } from '../../src/rules/buffs'
import { computeBuild } from '../../src/rules/build'
import { buffBonus } from '../../src/sim/buffs'
import { damageHero } from '../../src/sim/combat'
import { createWorld, stepWorld, type Input, type World } from '../../src/sim/world'
import { armedWorld, damageDone, dummy, type Loadout } from './arena'
import { IDLE, run } from './setup'

const LEFT: Input = { ...IDLE, buffs: [true, false] }
const RIGHT: Input = { ...IDLE, buffs: [false, true] }

function buffedWorld(left: BuffId | null, right: BuffId | null = null, level = 1, loadout: Loadout = {}): World {
  const world = armedWorld({ character: 'truongCo', neigong: null, ...loadout })
  world.buffs = [left && readySlot({ id: left, level }), right && readySlot({ id: right, level })]
  return world
}

const buffEvents = (world: World) => world.events.filter((event) => event.type === 'buff')

describe('buff', () => {
  test('bật kéo dài 6 giây, bấm lại được sau 15 giây kể từ lúc bật', () => {
    const world = buffedWorld('tuLoi')
    stepWorld(world, LEFT)
    expect(buffEvents(world)).toEqual([{ type: 'buff', x: world.hero.x, y: world.hero.y, id: 'tuLoi' }])

    run(world, 5.9)
    expect(buffBonus(world, 'damage')).toBe(20)
    run(world, 0.1)
    expect(buffBonus(world, 'damage')).toBe(0)

    run(world, 8.9)
    stepWorld(world, LEFT)
    expect(buffEvents(world)).toHaveLength(0)
    run(world, 0.1)
    stepWorld(world, LEFT)
    expect(buffEvents(world)).toHaveLength(1)
    expect(buffBonus(world, 'damage')).toBe(20)
  })

  test('bấm khi đang hồi thì không có gì xảy ra và không xếp hàng', () => {
    const world = buffedWorld('tuLoi')
    stepWorld(world, LEFT)
    run(world, 7)
    stepWorld(world, LEFT)
    expect(buffEvents(world)).toHaveLength(0)

    run(world, 10)
    expect(buffBonus(world, 'damage')).toBe(0)
  })

  test('bấm nút chưa gắn buff không lỗi', () => {
    const world = buffedWorld(null)
    stepWorld(world, { ...IDLE, buffs: [true, true] })

    expect(buffEvents(world)).toHaveLength(0)
  })

  test('đầu màn cả hai buff sẵn sàng', () => {
    const character = CHARACTERS[0]
    const build = computeBuild(character, 'chinhTong', [], [])
    const buffs: BuffLoadout = [{ id: 'tuLoi', level: 2 }, { id: 'trongTran', level: 3 }]
    const world = createWorld({ character, build, skills: [], wave: 1, seed: 1, buffs })

    expect(world.buffs).toEqual([
      { id: 'tuLoi', level: 2, remaining: 0, cooldown: 0 },
      { id: 'trongTran', level: 3, remaining: 0, cooldown: 0 },
    ])
  })

  test('buff cấp 0 không cộng gì', () => {
    const world = buffedWorld('tuLoi', null, 0)
    stepWorld(world, LEFT)

    expect(buffBonus(world, 'damage')).toBe(0)
  })

  test('hai buff bật chồng nhau', () => {
    const world = buffedWorld('tuLoi', 'trongTran')
    stepWorld(world, LEFT)
    stepWorld(world, RIGHT)

    expect([buffBonus(world, 'damage'), buffBonus(world, 'attackSpeed')]).toEqual([20, 25])
  })

  test('Tụ Lôi cấp 1: Thiên Tế Tấn Lôi 14 thành 16.8', () => {
    const world = buffedWorld('tuLoi', null, 1, { skills: [['lienLoi']] })
    const enemy = dummy(world, 0, 100)
    stepWorld(world, LEFT)

    expect(damageDone([enemy])).toBeCloseTo(16.8)
  })

  test('Trống Trận cấp 1: hồi chiêu chia 1.25', () => {
    const world = buffedWorld('trongTran', null, 1, { skills: [['lienLoi']] })
    stepWorld(world, LEFT)

    expect(world.cooldowns[0]).toBeCloseTo(1.3 / 1.25)
  })

  test('Hộ Thân Phù cấp 5: đòn 20, giáp 0, mất 10 máu', () => {
    const world = buffedWorld('hoThanPhu', null, 5)
    world.build.stats.armor = 0
    stepWorld(world, LEFT)
    damageHero(world, 20, null)

    expect(world.hero.maxHp - world.hero.hp).toBeCloseTo(10)
  })
})
