import { describe, expect, test } from 'vitest'
import { VARIANTS, variantsOf, type VariantId } from '../../src/data/variants'
import { spawnShot } from '../../src/sim/shots'
import { damageHero } from '../../src/sim/combat'
import { learn, switchVariant } from '../../src/sim/arts'
import { createBattle, startTraining } from '../../src/sim/run'
import { syncLoadout } from '../../src/sim/training'
import { stepWorld, type World } from '../../src/sim/world'
import { armedWorld, damageDone, dummy, record, surround } from './arena'
import { IDLE, run } from './setup'

function wielding(skillId: string, level: number, variant?: VariantId, extra: [string, number?, VariantId?][] = []): World {
  return armedWorld({ character: 'truongCo', skills: [[skillId, level, variant], ...extra], neigong: null })
}

function castOnce(world: World) {
  const events = record(world, 1 / 60)
  world.cooldowns.fill(Number.POSITIVE_INFINITY)
  return events
}

const hitsOn = (events: ReturnType<typeof record>) => events.filter((event) => event.type === 'enemyHit')
const castPoints = (events: ReturnType<typeof record>) =>
  events.flatMap((event) => (event.type === 'cast' ? [event.points] : []))[0]

test('mỗi chiêu Huyền Lôi có đúng ba hướng, tổng mười hai', () => {
  for (const skill of ['lienLoi', 'loiTrong', 'tranPhu', 'thienKiep']) expect(variantsOf(skill)).toHaveLength(3)
  expect(VARIANTS).toHaveLength(12)
  expect(variantsOf('saBao')).toEqual([])
})

describe('Thiên Tế Tấn Lôi', () => {
  test('Cuồng Lôi Chấn Địa nảy xa hơn mà không lặp mục tiêu', () => {
    const plain = wielding('lienLoi', 4)
    const linked = wielding('lienLoi', 4, 'lienHoan')
    for (const world of [plain, linked]) {
      world.hero.y = 20
      ;[60, 265, 470].forEach((dy) => dummy(world, 0, dy))
    }
    expect(hitsOn(castOnce(plain))).toHaveLength(1)
    const hits = hitsOn(castOnce(linked)).map((hit) => hit.type === 'enemyHit' && hit.y)
    expect(hits).toHaveLength(3)
    expect(new Set(hits).size).toBe(3)
  })

  test('Hồi Lôi quay lại mục tiêu còn sống nhưng giới hạn số lần đánh', () => {
    const lone = wielding('lienLoi', 4, 'hoiLoi')
    dummy(lone, 0, 60)
    const repeats = hitsOn(castOnce(lone))
    expect(repeats).toHaveLength(5)
    const [first, second] = repeats.map((hit) => (hit.type === 'enemyHit' ? hit.amount : 0))
    expect(second).toBeLessThan(first)

    const pair = wielding('lienLoi', 7, 'hoiLoi')
    dummy(pair, 0, 60)
    dummy(pair, 0, 100)
    expect(hitsOn(castOnce(pair))).toHaveLength(5)
  })

  test('Hồi Lôi không đánh lại xác đã chết', () => {
    const world = wielding('lienLoi', 4, 'hoiLoi')
    dummy(world, 0, 60, 1)
    expect(hitsOn(castOnce(world))).toHaveLength(1)
  })

  test.each(['tranPhu', 'loiTrong'])('Túy Tiên Tá Cốt chờ sẵn, %s kích nổ đúng một lần', (trigger) => {
    const world = wielding('lienLoi', 4, 'loiAn', [[trigger, 4]])
    world.cooldowns[1] = Number.POSITIVE_INFINITY
    const enemy = dummy(world, 0, 60)
    record(world, 1 / 60)
    expect(enemy.markTime).toBeGreaterThan(0)

    world.cooldowns[0] = Number.POSITIVE_INFINITY
    world.cooldowns[1] = 0
    const detonations = () => castOnce(world).concat(record(world, 0.2)).filter((event) => event.type === 'explosion' && event.skillId === 'lienLoi')
    expect(detonations()).toHaveLength(1)
    expect(enemy.markTime).toBe(0)
    world.cooldowns[1] = 0
    expect(detonations()).toHaveLength(0)
  })

  test('nhiều ấn nổ chung một đòn kích, mỗi quái chỉ trúng nổ một lần', () => {
    const lone = wielding('lienLoi', 4, 'loiAn', [['tranPhu', 4]])
    const crowd = wielding('lienLoi', 4, 'loiAn', [['tranPhu', 4]])
    const taken = (world: World, companions: number) => {
      world.cooldowns[0] = world.cooldowns[1] = Number.POSITIVE_INFINITY
      const target = dummy(world, 0, 60)
      const marked = [target, ...Array.from({ length: companions }, (_, index) => dummy(world, 10 + index, 60))]
      for (const enemy of marked) enemy.markTime = 4
      world.cooldowns[1] = 0
      castOnce(world)
      record(world, 0.2)
      return target.maxHp - target.hp
    }
    expect(taken(crowd, 5)).toBeCloseTo(taken(lone, 0))
  })

  test('Dư Âm và Dẫn Lôi không kích thêm ấn', () => {
    const world = wielding('lienLoi', 4, 'loiAn', [['loiTrong', 4], ['tranPhu', 4]])
    world.build.perks = { duAm: 5, danLoi: 5 }
    world.cooldowns[0] = world.cooldowns[2] = Number.POSITIVE_INFINITY
    const enemy = dummy(world, 0, 60)
    castOnce(world)
    enemy.markTime = 4
    record(world, 1.5)
    expect(enemy.markTime).toBeGreaterThan(0)
  })

  const sealedDrum = (drumLevel: number, drum?: VariantId) => {
    const world = wielding('loiTrong', drumLevel, drum, [['lienLoi', 4, 'loiAn']])
    world.cooldowns[1] = Number.POSITIVE_INFINITY
    return world
  }
  const hitsPerTarget = (world: World, offsets: number[]) => {
    const enemies = offsets.map((dx) => dummy(world, dx, 60))
    for (const enemy of enemies) enemy.markTime = 4
    const taken: number[] = enemies.map(() => 0)
    for (const event of castOnce(world).concat(record(world, 0.2))) {
      if (event.type !== 'enemyHit') continue
      const nearestFirst = enemies.map((enemy) => Math.hypot(enemy.x - event.x, enemy.y - event.y))
      taken[nearestFirst.indexOf(Math.min(...nearestFirst))] += 1
    }
    return taken
  }

  test.each([
    ['dayRa', 4],
    [undefined, 7],
  ] as const)('Cuồng Phong Sậu Điện %s cấp %i đẩy quái đi mà ấn vẫn nổ trúng', (drum, level) => {
    expect(hitsPerTarget(sealedDrum(level, drum), [0])).toEqual([2])
  })

  test('Hô Phong Pháp cấp 10 nổ trúng quái sau khi hất', () => {
    const world = wielding('loiTrong', 10, 'dayRa')
    dummy(world, 0, 60)
    expect(hitsOn(castOnce(world))).toHaveLength(2)
  })

  test('Hô Phong Pháp cấp 10: ấn và nổ thêm mỗi thứ trúng đúng một lần mỗi quái', () => {
    expect(hitsPerTarget(sealedDrum(10, 'dayRa'), [-6, 6])).toEqual([3, 3])
  })

  test('ấn hết hạn', () => {
    const world = wielding('lienLoi', 4, 'loiAn')
    const enemy = dummy(world, 0, 60)
    castOnce(world)
    record(world, 5)
    expect(enemy.markTime).toBe(0)
  })
})

describe('Thiên Lôi Chấn Nhạc', () => {
  test('Khí Tâm Phù dồn mọi lá vào điểm ngắm, đau hơn', () => {
    const plain = wielding('tranPhu', 7)
    const burst = wielding('tranPhu', 7, 'noPhu')
    const [a, b] = [plain, burst].map((world) => dummy(world, 0, 90))
    castOnce(plain)
    expect(castPoints(castOnce(burst))).toHaveLength(1)
    expect(b.maxHp - b.hp).toBeGreaterThan(a.maxHp - a.hp)
  })

  test('Ki Bán Phù giữ vùng làm chậm rồi tan, không đẩy quái ra', () => {
    const world = wielding('tranPhu', 7, 'phongAn')
    const inside = dummy(world, 0, 90)
    castOnce(world)
    expect(inside.y).toBe(world.hero.y + 90)
    const late = dummy(world, 20, 90)
    record(world, 0.2)
    expect(late.slowFactor).toBeLessThan(0.3)
    expect(late.hp).toBe(late.maxHp)
    record(world, 3)
    expect(world.fields).toEqual([])
  })

  test.each([
    [4, 0],
    [7, 1],
  ])('Ki Bán Phù cấp %i đốt quái (%i)', (level, burning) => {
    const world = wielding('tranPhu', level, 'phongAn')
    const enemy = dummy(world, 0, 90)
    castOnce(world)
    expect(Math.sign(enemy.burnTime)).toBe(burning)
  })

  test('Thúc Phược Chú chờ quái tới mới nổ', () => {
    const world = wielding('tranPhu', 4, 'buaBay')
    const events = castOnce(world).concat(record(world, 1))
    expect(events.filter((event) => event.type === 'explosion')).toEqual([])
    expect(world.fields).toHaveLength(2)
    const [trap] = world.fields
    const enemy = dummy(world, trap.x - world.hero.x, trap.y - world.hero.y)
    expect(record(world, 0.2).some((event) => event.type === 'explosion')).toBe(true)
    expect(enemy.hp).toBeLessThan(enemy.maxHp)
    expect(world.fields).not.toContain(trap)
  })

  test('hai lá Thúc Phược Chú cùng lượt không cộng dồn lên một quái', () => {
    const world = wielding('tranPhu', 4, 'buaBay')
    castOnce(world)
    const [first, second] = world.fields
    const caught = dummy(world, first.x - world.hero.x, first.y - world.hero.y)
    record(world, 0.6)
    const afterFirst = caught.hp
    const late = dummy(world, second.x - world.hero.x, second.y - world.hero.y)
    record(world, 0.2)
    expect(late.hp).toBeLessThan(late.maxHp)
    expect(caught.hp).toBe(afterFirst)
  })

  test('Thúc Phược Chú hết hạn và không quá ba lá', () => {
    const world = wielding('tranPhu', 7, 'buaBay')
    for (let cast = 0; cast < 3; cast++) {
      world.cooldowns[0] = 0
      castOnce(world)
    }
    expect(world.fields).toHaveLength(3)
    expect(record(world, 10).filter((event) => event.type === 'explosion')).toEqual([])
    expect(world.fields).toEqual([])
  })

  test('Thúc Phược Chú kích Dẫn Lôi lúc nổ', () => {
    const world = wielding('tranPhu', 4, 'buaBay')
    world.build.perks = { danLoi: 1 }
    castOnce(world)
    const [trap] = world.fields
    dummy(world, trap.x - world.hero.x, trap.y - world.hero.y)
    expect(record(world, 1).filter((event) => event.type === 'skyBolt')).toHaveLength(1)
  })
})

describe('Cuồng Phong Sậu Điện', () => {
  const distance = (world: World, enemy: { x: number; y: number }) => Math.hypot(enemy.x - world.hero.x, enemy.y - world.hero.y)

  test('Hô Phong Pháp hất quái xa hơn ngay từ cấp 4, trùm không bị đẩy', () => {
    const world = wielding('loiTrong', 4, 'dayRa')
    const enemy = dummy(world, 0, 60)
    castOnce(world)
    expect(distance(world, enemy)).toBeCloseTo(140)
  })

  test.each([4, 7])('Cửu Thiên Cương Phong kéo quái lại gần ở cấp %i, không đẩy ngược', (level) => {
    const world = wielding('loiTrong', level, 'hutVao')
    const far = dummy(world, 0, 120)
    const close = dummy(world, 40, 0)
    castOnce(world)
    record(world, 0.2)
    expect(distance(world, far)).toBeCloseTo(60)
    expect(distance(world, close)).toBeLessThanOrEqual(40)
    expect(distance(world, close)).toBeGreaterThanOrEqual(29)
  })

  test.each([
    [4, 0],
    [7, 1],
  ])('Hô Phong Pháp cấp %i làm chậm quái bị hất (%i)', (level, slowed) => {
    const world = wielding('loiTrong', level, 'dayRa')
    const enemy = dummy(world, 0, 60)
    castOnce(world)
    expect(distance(world, enemy)).toBeCloseTo(140)
    expect(Math.sign(enemy.slowTime)).toBe(slowed)
  })

  test.each([
    [4, 0],
    [7, 1],
  ])('Cửu Thiên Cương Phong cấp %i hút máu (%i)', (level, healed) => {
    const world = wielding('loiTrong', level, 'hutVao')
    dummy(world, 0, 60)
    world.hero.hp = world.hero.maxHp / 2
    castOnce(world)
    expect(Math.sign(world.hero.hp - world.hero.maxHp / 2)).toBe(healed)
  })

  test('Thiên Thanh Địa Trọc phá đạn quanh mình và giảm sát thương trong chốc lát', () => {
    const world = wielding('loiTrong', 4, 'hoThe')
    const shot = { owner: 'enemy' as const, vx: 0, vy: 0, radius: 6, damage: 10, scale: 1, remaining: 5, pierce: 0 }
    spawnShot(world, { ...shot, x: world.hero.x + 50, y: world.hero.y })
    spawnShot(world, { ...shot, x: world.hero.x + 300, y: world.hero.y })
    castOnce(world)
    record(world, 0.1)
    expect(world.shots).toHaveLength(1)
    const before = world.hero.hp
    damageHero(world, 50, null)
    const braced = before - world.hero.hp
    record(world, 2)
    world.hero.hp = before
    damageHero(world, 50, null)
    expect(braced).toBeCloseTo((before - world.hero.hp) * 0.8)
  })
})

describe('Lôi Động Cửu Thiên', () => {
  test('Ngũ Lôi Chánh Pháp rơi nhiều hơn, mỗi tia yếu hơn', () => {
    const plain = wielding('thienKiep', 4)
    const rain = wielding('thienKiep', 4, 'muaSet')
    expect(castPoints(castOnce(plain))).toHaveLength(9)
    expect(castPoints(castOnce(rain))).toHaveLength(14)
  })

  test('Truy Kích đuổi theo quái đang chạy', () => {
    const world = wielding('thienKiep', 4, 'truyKich')
    const enemy = dummy(world, 0, 60)
    castOnce(world)
    expect(enemy.hp).toBe(enemy.maxHp)
    enemy.x += 150
    record(world, 0.8)
    expect(enemy.hp).toBeLessThan(enemy.maxHp)
    expect(world.fields).toEqual([])
  })

  test('Truy Kích đổi mục tiêu khi quái chết, không dồn quá hai tia một mục tiêu', () => {
    const lone = wielding('thienKiep', 4, 'truyKich')
    dummy(lone, 0, 60)
    castOnce(lone)
    expect(lone.fields).toHaveLength(2)

    const world = wielding('thienKiep', 4, 'truyKich')
    const first = dummy(world, 0, 60)
    castOnce(world)
    const second = dummy(world, 120, 0)
    first.dead = true
    record(world, 0.8)
    expect(second.hp).toBeLessThan(second.maxHp)
  })

  test('Truy Kích không ra chiêu khi vắng quái', () => {
    const world = wielding('thienKiep', 4, 'truyKich')
    record(world, 0.5)
    expect(world.cooldowns[0]).toBe(0)
  })

  test('Lôi Trận giữ một vùng, đánh nhiều nhịp rồi tan', () => {
    const world = wielding('thienKiep', 4, 'loiTran')
    const inside = dummy(world, 0, 60)
    const outside = dummy(world, 300, 0)
    const events = castOnce(world).concat(record(world, 4))
    expect(hitsOn(events)).toHaveLength(6)
    expect(inside.maxHp - inside.hp).toBeGreaterThan(0)
    expect(outside.hp).toBe(outside.maxHp)
    expect(world.fields).toEqual([])
  })

  test('Lôi Trận cấp 10 chỉ hiện vụ nổ khi nổ thật, một lần mỗi quái', () => {
    const world = wielding('thienKiep', 10, 'loiTran')
    dummy(world, 0, 60)
    dummy(world, 0, -40)
    const events = castOnce(world).concat(record(world, 4))
    expect(events.filter((event) => event.type === 'explosion')).toHaveLength(2)
  })

  test('Lôi Trận giới hạn số quái mỗi nhịp', () => {
    const world = wielding('thienKiep', 4, 'loiTran')
    surround(world, 30)
    expect(hitsOn(castOnce(world))).toHaveLength(16)
  })
})

test('mỗi hướng đều gây sát thương trong sân đông quái', () => {
  for (const { id, skillId } of VARIANTS) {
    const world = wielding(skillId, 10, id)
    const enemies = surround(world)
    run(world, 8)
    expect(damageDone(enemies), id).toBeGreaterThan(0)
  }
})

test('qua màn thì bùa và lôi trận biến mất', () => {
  const world = wielding('tranPhu', 4, 'buaBay')
  castOnce(world)
  world.time = 1000
  stepWorld(world, IDLE)
  expect(world.status).toBe('cleared')
  expect(world.fields).toEqual([])
})

test('sân tập đổi hướng thì bỏ bùa và ấn của hướng cũ', () => {
  const learnAll = ['root', 'root', 'root'].reduce(
    (current, slot, index) => learn(current, slot as 'root', index === 2 ? 'loiAn' : undefined)!,
    startTraining('truongCo', 1),
  )
  const world = createBattle(learnAll)
  const enemy = world.enemies[0]
  enemy.markTime = 4
  const switched = switchVariant(learnAll, 'root', 'hoiLoi')!
  syncLoadout(world, switched)
  expect(world.skills[0]).toMatchObject({ level: 4, variant: 'hoiLoi' })
  expect(enemy.markTime).toBe(0)
})
