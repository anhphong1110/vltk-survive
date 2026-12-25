import { describe, expect, test } from 'vitest'
import { SKILLS, skillById } from '../../src/data/skills'
import { BEHAVIORS } from '../../src/sim/behaviors'
import { damageHero } from '../../src/sim/combat'
import { applyStatus } from '../../src/sim/statuses'
import type { Enemy } from '../../src/sim/enemies'
import { viewRect, type World } from '../../src/sim/world'
import { armedWorld, damageDone, dummy, record, surround } from './arena'
import { run } from './setup'

const ATTACKS = SKILLS.filter((skill) => skill.id !== 'thietBich' && skill.id !== 'linhMoc')
const LEVELS = [1, 4, 7, 10] as const

describe.each(LEVELS)('cấp %i', (level) => {
  test.each(ATTACKS)('$id gây sát thương', ({ id }) => {
    const world = armedWorld({ skills: [[id, level]], neigong: null })
    const enemies = surround(world)
    run(world, 10)
    expect(damageDone(enemies)).toBeGreaterThan(0)
  })

  test('thietBich chặn đòn', () => {
    const world = armedWorld({ skills: [['thietBich', level]], neigong: null })
    surround(world)
    run(world, 0.1)
    for (let hit = 0; hit < skillById('thietBich').levels[level - 1].count; hit++) damageHero(world, 10, null)
    expect(world.hero.hp).toBe(world.hero.maxHp)
    damageHero(world, 10, null)
    expect(world.hero.hp).toBeLessThan(world.hero.maxHp)
  })

  test('linhMoc hồi máu', () => {
    const world = armedWorld({ skills: [['linhMoc', level]], neigong: null })
    surround(world)
    world.hero.hp = 10
    run(world, 10)
    expect(world.hero.hp).toBeGreaterThan(10)
  })
})

test('mọi kiểu chiêu đều có cách ra đòn', () => {
  expect(SKILLS.every((skill) => typeof BEHAVIORS[skill.behavior] === 'function')).toBe(true)
})

describe('hồi chiêu', () => {
  const casts = (skills: [string][], attackSpeed: number) => {
    const world = armedWorld({ skills, neigong: null })
    surround(world)
    world.build.stats.attackSpeed = attackSpeed
    return record(world, 3.1).filter((event) => event.type === 'cast').length
  }

  test('theo tốc đánh, mỗi ô tính riêng', () => {
    expect(casts([['chanChungKich']], 100)).toBe(2)
    expect(casts([['chanChungKich']], 200)).toBe(4)
    expect(casts([['chanChungKich'], ['chanChungKich']], 100)).toBe(4)
  })

  test('chiêu nhắm mục tiêu chờ đến khi có quái trong tầm', () => {
    const world = armedWorld({ skills: [['nguyetNha']] })
    expect(record(world, 2).filter((event) => event.type === 'cast')).toHaveLength(0)
    const enemy = dummy(world, 50, 0)
    expect(record(world, 0.1).filter((event) => event.type === 'cast')).toHaveLength(1)
    expect(damageDone([enemy])).toBeGreaterThan(0)
  })

  test('tầm đánh nới tầm chiêu', () => {
    const hit = (range: number) => {
      const world = armedWorld({ skills: [['chanChungKich']] })
      world.build.stats.range = range
      const enemy = dummy(world, 150, 0)
      run(world, 0.1)
      return damageDone([enemy]) > 0
    }
    expect(hit(100)).toBe(false)
    expect(hit(150)).toBe(true)
  })
})

describe('hình chiêu', () => {
  test('sự kiện ra chiêu mang mã chiêu, cấp và từng điểm nảy', () => {
    const world = armedWorld({ skills: [['lienLoi', 4]] })
    surround(world)
    const cast = record(world, 0.1).find((event) => event.type === 'cast')
    expect(cast).toMatchObject({ skillId: 'lienLoi', level: 4 })
    expect(cast?.points).toHaveLength(7)
  })

  test.each(['thienHoa', 'thienKiep', 'lacVuDao'])('%s chỉ đánh trong màn hình', (id) => {
    const world = armedWorld({ skills: [[id]] })
    const inside = dummy(world, 300, 150)
    const outside = dummy(world, 0, 0)
    const view = viewRect(world.hero)
    outside.x = view.x - 5
    run(world, 0.1)
    expect(damageDone([inside])).toBeGreaterThan(0)
    expect(damageDone([outside])).toBe(0)
  })

  test('đao bay về trúng một quái lượt đi và một quái lượt về', () => {
    const world = armedWorld({ skills: [['saNhan']] })
    const enemies = [40, 70, 100].map((x) => dummy(world, x, 0))
    const hits = record(world, 1.5).filter((event) => event.type === 'enemyHit')
    expect(hits).toHaveLength(2)
    expect(damageDone(enemies)).toBeGreaterThan(0)
  })

  test('đao bay về cấp 7 xuyên mọi quái cả hai lượt', () => {
    const world = armedWorld({ skills: [['saNhan', 7]] })
    world.build.stats.attackSpeed = 10
    const enemies = [40, 70, 100].map((x) => dummy(world, x, 0))
    record(world, 1.5)
    const perHit = skillById('saNhan').levels[6].damage
    for (const enemy of enemies) expect(damageDone([enemy])).toBeGreaterThanOrEqual(perHit * 2)
  })

  test('cấp 10 nổ thêm một tầng', () => {
    const explosions = (level: number) => {
      const world = armedWorld({ skills: [['lacChuy', level]] })
      surround(world)
      return record(world, 0.1).filter((event) => event.type === 'explosion')
    }
    expect(explosions(7)).toHaveLength(0)
    expect(explosions(10)[0]).toMatchObject({ skillId: 'lacChuy', radius: 48 })
  })

  test('hố hút kéo quái về tâm', () => {
    const world = armedWorld({ skills: [['luuSa']] })
    dummy(world, 100, 0)
    const pulled = dummy(world, 160, 0)
    const start = pulled.x
    run(world, 0.5)
    expect(pulled.x).toBeLessThan(start)
  })

  test('nhienHuyet tốn 5% máu và không giết nhân vật', () => {
    const world = armedWorld({ skills: [['nhienHuyet']] })
    surround(world)
    run(world, 0.1)
    expect(world.hero.hp).toBeCloseTo(world.hero.maxHp * 0.95)
    world.hero.hp = 2
    run(world, 5)
    expect(world.hero.hp).toBe(1)
    expect(world.status).toBe('fighting')
  })
})

describe('trạng thái', () => {
  test('cháy gây 20% đòn mỗi giây trong 3 giây', () => {
    const world = armedWorld()
    const enemy = dummy(world, 200, 0)
    applyStatus(enemy, 'burn', 100)
    run(world, 4)
    expect(damageDone([enemy])).toBeCloseTo(60)
  })

  test('độc gây 10% đòn mỗi giây mỗi lớp, tối đa 5 lớp', () => {
    const world = armedWorld()
    const enemy = dummy(world, 200, 0)
    for (let stack = 0; stack < 8; stack++) applyStatus(enemy, 'poison', 100)
    expect(enemy.poisonStacks).toBe(5)
    run(world, 4)
    expect(damageDone([enemy])).toBeCloseTo(150)
    expect(enemy.poisonStacks).toBe(0)
  })

  test('chậm 40% trong 2 giây', () => {
    const world = armedWorld()
    const enemy = dummy(world, 300, 0)
    enemy.speed = 60
    applyStatus(enemy, 'slow', 0.4)
    const start = enemy.x
    run(world, 2)
    expect(start - enemy.x).toBeCloseTo(72)
    run(world, 1)
    expect(start - enemy.x).toBeCloseTo(132)
  })

  test.each([
    ['docVu', 'poisonStacks'],
    ['hoaLo', 'burnTime'],
    ['nguyetNha', 'slowTime'],
  ] as const)('%s gây hiệu ứng theo nhãn từ cấp 1', (id, field) => {
    const world = armedWorld({ skills: [[id]] })
    const enemy = dummy(world, 20, 0)
    run(world, 0.2)
    expect(enemy[field]).toBeGreaterThan(0)
  })

  test('đẩy lùi 40 px từ cấp 7', () => {
    const pushed = (level: number) => {
      const world = armedWorld({ skills: [['chanChungKich', level]] })
      const enemy = dummy(world, 60, 0)
      const start = enemy.x
      run(world, 0.1)
      return enemy.x - start
    }
    expect(pushed(6)).toBe(0)
    expect(pushed(7)).toBeCloseTo(40)
  })

  test.each([
    ['noTrieu', 1, 0.03],
    ['chanChungKich', 1, 0],
    ['nhienHuyet', 7, 0.03],
  ] as const)('%s cấp %i hút %f sát thương gây ra', (id, level, rate) => {
    const world = armedWorld({ skills: [[id, level]], neigong: null })
    const enemy = dummy(world, 40, 0)
    world.hero.hp = 50
    run(world, 0.02)
    const cost = id === 'nhienHuyet' ? world.hero.maxHp * 0.05 : 0
    expect(world.hero.hp).toBeCloseTo(50 - cost + damageDone([enemy]) * rate)
  })
})

const cluster = (world: World) =>
  Array.from({ length: 10 }, (_, index) => dummy(world, 45 + index * 2, (index - 5) * 3))

const moved = (enemies: Enemy[], act: () => void) => {
  const starts = enemies.map(({ x, y }) => ({ x, y }))
  act()
  return enemies.map(({ x, y }, index) => Math.hypot(x - starts[index].x, y - starts[index].y))
}

describe('khiên', () => {
  const guarded = (level: number) => {
    const world = armedWorld({ skills: [['thietBich', level]], neigong: null })
    world.build.stats.armor = 0
    return world
  }

  test.each([20, 40, 1000])('một lớp chặn trọn đòn %i', (raw) => {
    const world = guarded(1)
    run(world, 0.02)
    damageHero(world, raw, null)
    expect(world.hero.hp).toBe(world.hero.maxHp)
    expect(world.guards[0]?.charges ?? 0).toBe(0)
  })

  test.each([
    [1, 15],
    [7, 30],
    [10, 63],
  ])('cấp %i đánh trả kẻ tấn công %i sát thương', (level, damage) => {
    const world = guarded(level)
    const attacker = dummy(world, 20, 0)
    run(world, 0.02)
    damageHero(world, 20, attacker)
    run(world, 0.02)
    expect(damageDone([attacker])).toBeCloseTo(damage)
  })

  test('không có kẻ tấn công thì không đánh ai', () => {
    const world = guarded(4)
    const bystander = dummy(world, 20, 0)
    run(world, 0.02)
    damageHero(world, 20, null)
    run(world, 0.02)
    expect(damageDone([bystander])).toBe(0)
  })
})

describe('mỗi lần ra chiêu', () => {
  test.each(['chanChungKich', 'loiTrong', 'thuyTien', 'lietQuyen'])('%s cấp 10 chỉ đẩy lùi 40 px', (id) => {
    const world = armedWorld({ skills: [[id, 10]], neigong: null })
    const enemies = cluster(world)
    for (const distance of moved(enemies, () => run(world, 0.02))) expect(distance).toBeCloseTo(40)
  })

  test('đòn rơi chồng nhau chỉ đẩy lùi một lần', () => {
    const world = armedWorld({ skills: [['tranPhu', 7]], neigong: null })
    const enemy = dummy(world, 60, 0)
    const [distance] = moved([enemy], () => run(world, 0.02))
    expect(distance).toBeCloseTo(40)
  })

  test('nổ cấp 10 không thêm lớp độc', () => {
    const world = armedWorld({ skills: [['baoNang', 10]], neigong: null })
    const enemy = dummy(world, 60, 0)
    run(world, 0.02)
    expect(enemy.poisonStacks).toBe(1)
  })

  test.each([
    [0, 0.03 * 44.8],
    [0.1, 0.03 * 44.8 + 0.1 * 67.2],
  ])('nổ cấp 10 chỉ hút máu theo chỉ số %f của nhân vật', (leech, healed) => {
    const world = armedWorld({ skills: [['noTrieu', 10]], neigong: null })
    world.build.stats.leech = leech
    dummy(world, 40, 0)
    world.hero.hp = 10
    run(world, 0.02)
    expect(world.hero.hp - 10).toBeCloseTo(healed)
  })

  test('mỗi quái chỉ chịu một vụ nổ dù cả đám cùng nổ', () => {
    const world = armedWorld({ skills: [['noTrieu', 10]], neigong: null })
    const enemies = cluster(world)
    run(world, 0.02)
    for (const enemy of enemies) expect(damageDone([enemy])).toBeCloseTo(44.8 * 1.5)
  })

  test('hai đòn rơi trúng cùng quái chỉ nổ một lần', () => {
    const world = armedWorld({ skills: [['lacChuy', 10]], neigong: null })
    const enemy = dummy(world, 60, 0)
    run(world, 0.02)
    expect(damageDone([enemy])).toBeCloseTo(84 * 2 + 42)
  })

  test('hai thú cùng vồ chỉ nổ một lần và đẩy lùi một lần', () => {
    const world = armedWorld({ skills: [['goiBao', 10]], neigong: null })
    const enemy = dummy(world, 30, 0)
    const [distance] = moved([enemy], () => run(world, 0.02))
    expect(damageDone([enemy])).toBeCloseTo(67.2 * 2 + 33.6)
    expect(distance).toBeCloseTo(40)
  })

  test.each(['thienHoa', 'thienKiep', 'lacVuDao'])('%s cấp 10 không nổ ra ngoài màn hình', (id) => {
    const world = armedWorld({ skills: [[id, 10]], neigong: null })
    const view = viewRect(world.hero)
    const inside = dummy(world, 0, 0)
    inside.x = view.x + 5
    const outside = dummy(world, 0, 0)
    outside.x = view.x - 20
    run(world, 0.02)
    expect(damageDone([inside])).toBeGreaterThan(0)
    expect(damageDone([outside])).toBe(0)
  })
})

describe('Nộ Triều và Triền Căn', () => {
  test.each([1, 4, 7, 10])('noTrieu cấp %i đẩy lùi 40 px, từ cấp 7 thêm làm chậm', (level) => {
    const world = armedWorld({ skills: [['noTrieu', level]], neigong: null })
    const enemy = dummy(world, 60, 0)
    const [distance] = moved([enemy], () => run(world, 0.02))
    expect(distance).toBeCloseTo(40)
    expect(enemy.slowTime > 0).toBe(level >= 7)
  })

  test('trienCan làm chậm 80%', () => {
    const world = armedWorld({ skills: [['trienCan']], neigong: null })
    const enemy = dummy(world, 150, 0)
    enemy.speed = 60
    run(world, 0.02)
    const [distance] = moved([enemy], () => run(world, 1))
    expect(distance).toBeCloseTo(12)
  })

  test('chậm yếu hơn không gỡ rễ trói', () => {
    const world = armedWorld()
    const enemy = dummy(world, 300, 0)
    applyStatus(enemy, 'slow', 0.8)
    applyStatus(enemy, 'slow', 0.4)
    expect(enemy.slowFactor).toBeCloseTo(0.2)
    run(world, 2.1)
    applyStatus(enemy, 'slow', 0.4)
    expect(enemy.slowFactor).toBeCloseTo(0.6)
  })
})

test('cùng seed cho cùng kết quả khi đủ 6 chiêu', () => {
  const play = () => {
    const skills: [string, number][] = [['thienHoa', 10], ['goiBao', 10], ['anhDao', 10], ['phiDiep', 10], ['hoiYenDao', 10], ['luuSa', 10]]
    const world = armedWorld({ skills, character: 'hongLac', seed: 5 })
    world.spawnBudget = 8
    world.hero.hp = Number.MAX_SAFE_INTEGER
    run(world, 10)
    return JSON.stringify([world.enemies, world.shots, world.areas, world.summons, world.orbits, world.collected])
  }
  expect(play()).toBe(play())
})
