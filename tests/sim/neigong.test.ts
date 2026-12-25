import { describe, expect, test } from 'vitest'
import { NEIGONGS } from '../../src/data/characters'
import type { NeigongId } from '../../src/data/types'
import { damageHero, strikeEnemy } from '../../src/sim/combat'
import { NEIGONG } from '../../src/sim/neigong'
import { applyStatus } from '../../src/sim/statuses'
import { armedWorld, damageDone, dummy, record, surround } from './arena'
import { run } from './setup'

function versus<T>(measure: (neigong: NeigongId | null) => T, neigong: NeigongId): [T, T] {
  return [measure(null), measure(neigong)]
}

test('mỗi nội công có một bộ móc', () => {
  expect(Object.keys(NEIGONG).sort()).toEqual(NEIGONGS.map((neigong) => neigong.id).sort())
})

test('phanDon trả lại 30% sát thương nhận vào', () => {
  const [without, withIt] = versus((neigong) => {
    const world = armedWorld({ neigong })
    world.build.stats.armor = 0
    const enemy = dummy(world, 20, 0)
    damageHero(world, 20, enemy)
    return damageDone([enemy])
  }, 'phanDon')
  expect(without).toBe(0)
  expect(withIt).toBeCloseTo(6)
})

test.each([
  ['xaKich', 300],
  ['hanKich', 30],
] as const)('%s làm đòn mạnh hơn', (id, distance) => {
  const [without, withIt] = versus((neigong) => {
    const world = armedWorld({ skills: [['chanChungKich']], neigong })
    const enemy = dummy(world, distance, 0)
    applyStatus(enemy, 'slow', 0.4)
    for (let hit = 0; hit < 40; hit++) strikeEnemy(world, enemy, { skill: world.skills[0], damage: 0 })
    return damageDone([enemy])
  }, id)
  expect(withIt).toBeGreaterThan(without)
})

test('docTichTu cho độc vượt 5 lớp', () => {
  const [without, withIt] = versus((neigong) => {
    const world = armedWorld({ character: 'macThanhDang', skills: [['phiDiep', 10]], neigong })
    world.build.stats.attackSpeed = 400
    const enemy = dummy(world, 80, 0)
    run(world, 3)
    return enemy.poisonStacks
  }, 'docTichTu')
  expect(without).toBe(5)
  expect(withIt).toBeGreaterThan(5)
})

test('thuNhanh cho thú đánh nhanh hơn 30%', () => {
  const [without, withIt] = versus((neigong) => {
    const world = armedWorld({ skills: [['goiBao']], neigong })
    dummy(world, 40, 0)
    return record(world, 30).filter((event) => event.type === 'attack').length
  }, 'thuNhanh')
  expect(withIt / without).toBeCloseTo(1.3, 1)
})

test('hutMauKep gấp đôi mọi nguồn hút máu', () => {
  const [without, withIt] = versus((neigong) => {
    const world = armedWorld({ skills: [['noTrieu']], neigong })
    world.build.stats.leech = 0.02
    dummy(world, 40, 0)
    world.hero.hp = 10
    run(world, 0.02)
    return world.hero.hp - 10
  }, 'hutMauKep')
  expect(withIt).toBeCloseTo(without * 2)
})

test('hutMauKep gấp đôi máu Linh Mộc hồi', () => {
  const [without, withIt] = versus((neigong) => {
    const world = armedWorld({ character: 'haiTrieu', skills: [['linhMoc']], neigong })
    world.hero.hp = 10
    const healed = record(world, 0.05).filter((event) => event.type === 'heal')
    return [world.hero.hp - 10, healed[0]?.amount]
  }, 'hutMauKep')
  expect(without).toEqual([3, 3])
  expect(withIt).toEqual([6, 6])
})

describe('hoaBao', () => {
  test('quái đang cháy chết thì nổ 50% đòn cuối trong 48 px', () => {
    const [without, withIt] = versus((neigong) => {
      const world = armedWorld({ character: 'hongLac', neigong })
      const burning = dummy(world, 200, 0, 10)
      const near = dummy(world, 240, 0)
      const far = dummy(world, 290, 0)
      applyStatus(burning, 'burn', 1)
      run(world, 0.02)
      strikeEnemy(world, burning, { skill: null, damage: 40 })
      run(world, 0.05)
      return [damageDone([near]), damageDone([far])]
    }, 'hoaBao')
    expect(without).toEqual([0, 0])
    expect(withIt).toEqual([20, 0])
  })

  test('nổ dây chuyền lan dần từng bước và tắt hẳn', () => {
    const world = armedWorld({ character: 'hongLac' })
    const row = Array.from({ length: 8 }, (_, index) => dummy(world, -200 + index * 40, 100, 1))
    for (const enemy of row) applyStatus(enemy, 'burn', 1)
    run(world, 0.02)
    strikeEnemy(world, row[0], { skill: null, damage: 1000 })
    run(world, 0.02)
    expect(world.enemies).toHaveLength(6)
    run(world, 0.5)
    expect(world.enemies).toHaveLength(0)
    expect(world.blasts).toHaveLength(0)
  })

  test('chết vì nhịp cháy cuối cùng cũng nổ', () => {
    const world = armedWorld({ character: 'hongLac' })
    const burning = dummy(world, 200, 0)
    applyStatus(burning, 'burn', 10)
    run(world, 0.02)
    strikeEnemy(world, burning, { skill: null, damage: 1 })
    burning.hp = 5.9
    const events = record(world, 3.5)
    expect(events.some((event) => event.type === 'explosion')).toBe(true)
  })

  test('chiêu cháy kết liễu ngay cũng nổ', () => {
    const world = armedWorld({ character: 'hongLac', skills: [['hoaXa']] })
    dummy(world, 60, 0, 1)
    expect(record(world, 0.5).some((event) => event.type === 'explosion')).toBe(true)
  })
})

test('lieuMang tăng tốc đánh đến +100% khi cạn máu', () => {
  const casts = (neigong: NeigongId | null, health: number) => {
    const world = armedWorld({ skills: [['chanChungKich']], neigong })
    world.build.stats.attackSpeed = 100
    world.hero.hp = world.hero.maxHp * health
    surround(world)
    return record(world, 16).filter((event) => event.type === 'cast').length
  }
  expect(casts(null, 0.001)).toBe(10)
  expect(casts('lieuMang', 1)).toBe(10)
  expect(casts('lieuMang', 0.5)).toBe(15)
  expect(casts('lieuMang', 0.001)).toBe(20)
})

test.each(['lienLoi', 'vuDan'])('loiNay cho %s trúng thêm đúng 3 mục tiêu', (id) => {
  const [without, withIt] = versus((neigong) => {
    const world = armedWorld({ character: 'truongCo', skills: [[id]], neigong })
    const enemies = surround(world)
    run(world, 0.02)
    return enemies.filter((enemy) => enemy.hp < enemy.maxHp).length
  }, 'loiNay')
  expect(withIt - without).toBe(3)
})

describe('khienCat', () => {
  test('khiên 20% máu đỡ đòn trước', () => {
    const [without, withIt] = versus((neigong) => {
      const world = armedWorld({ character: 'saMan', neigong })
      world.build.stats.armor = 0
      damageHero(world, 30, null)
      return world.hero.maxHp - world.hero.hp
    }, 'khienCat')
    expect(without).toBe(30)
    expect(withIt).toBeCloseTo(30 - 115 * 0.2)
  })

  test('sau 3 giây không trúng đòn thì hồi 5% máu tối đa mỗi giây', () => {
    const world = armedWorld({ character: 'saMan' })
    damageHero(world, 1000 / 23, null)
    world.hero.hp = world.hero.maxHp
    run(world, 2.9)
    expect(world.hero.shield).toBe(0)
    run(world, 1.1)
    expect(world.hero.shield).toBeCloseTo(115 * 0.05, 0)
    run(world, 10)
    expect(world.hero.shield).toBeCloseTo(115 * 0.2)
  })
})
