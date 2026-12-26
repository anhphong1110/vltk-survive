import { describe, expect, test } from 'vitest'
import { MANUAL_TUNING, type ManualId } from '../../src/data/manuals'
import { skillById } from '../../src/data/skills'
import type { VariantId } from '../../src/data/variants'
import { isEligible } from '../../src/rules/manuals'
import { readySlot } from '../../src/rules/buffs'
import type { OwnedSkill } from '../../src/rules/build'
import type { Learned } from '../../src/rules/tree'
import { castChain } from '../../src/sim/behaviors/chain'
import { landStrikes } from '../../src/sim/behaviors/landing'
import { castNova } from '../../src/sim/behaviors/nova'
import { castStrike } from '../../src/sim/behaviors/strike'
import type { CastFn } from '../../src/sim/behaviors/shared'
import { newCast, repeatOf } from '../../src/sim/cast'
import { damageHero } from '../../src/sim/combat'
import { spawnBoss, type Enemy } from '../../src/sim/enemies'
import { chooseManual, drawManuals, finishWave, startRun } from '../../src/sim/run'
import { STEP, stepWorld, type Input, type World } from '../../src/sim/world'
import { armedWorld, dummy, record, type Loadout } from './arena'
import { clearedWorld, inShop } from './runs'
import { IDLE } from './setup'

const armed = (manuals: ManualId | ManualId[], loadout: Loadout = {}) =>
  armedWorld({ character: 'truongCo', neigong: null, manuals: [manuals].flat(), ...loadout })

const lost = (enemy: Enemy) => enemy.maxHp - enemy.hp

function cast(world: World, behavior: CastFn, skill: OwnedSkill = world.skills[0]) {
  world.events.length = 0
  world.grid.rebuild(world.enemies)
  const def = skillById(skill.skillId)
  behavior(world, skill, def, def.levels[skill.level - 1])
  return world.events
}

const skyBolts = (world: World, skill?: OwnedSkill) => cast(world, castStrike, skill).filter((event) => event.type === 'skyBolt')

describe('năm lần chọn bí kíp', () => {
  test('mời sau màn 2, 4, 8, 12, 16', () => {
    const offered = Array.from({ length: 19 }, (_, index) => index + 1).filter((wave) => {
      const run = { ...startRun('truongCo', 'chinhTong', 7), wave }
      return finishWave(run, clearedWorld(run)).manualOffer.length > 0
    })
    expect(offered).toEqual([2, 4, 8, 12, 16])
  })

  test.each<[ManualId, string]>([
    ['tuDien', 'lienLoi'],
    ['loiCuong', 'loiTrong'],
    ['phuDan', 'tranPhu'],
    ['thienUy', 'thienKiep'],
  ])('%s cần %s', (manual, skillId) => {
    expect(isEligible(manual, [], true)).toBe(false)
    expect(isEligible(manual, [{ skillId, level: 1 }], false)).toBe(true)
  })

  test('Hành Vân luôn hợp, Dư Lực cần buff đã học', () => {
    expect(isEligible('hanhVan', [], false)).toBe(true)
    expect(isEligible('duLuc', [], false)).toBe(false)
    expect(isEligible('duLuc', [], true)).toBe(true)

    const offered = (learned: Learned) =>
      new Set(Array.from({ length: 40 }, (_, seed) => drawManuals(inShop({ wave: 8, seed, learned }))).flat())
    expect(offered({ root: 1 }).has('duLuc')).toBe(false)
    expect(offered({ root: 1, buffA: 1 }).has('duLuc')).toBe(true)
    const rest = { ...inShop({ learned: { root: 1, buffA: 1 } }), manualOffer: ['duLuc' as const] }
    expect(chooseManual(rest, 'duLuc')!.manuals).toEqual(['duLuc'])
  })
})

describe('Tụ Điện', () => {
  const setup = (variant?: VariantId) => {
    const world = armed('tuDien', { skills: [['lienLoi', 4, variant]] })
    const target = dummy(world, 0, 60)
    const strikes = () => {
      const before = lost(target)
      cast(world, castChain)
      return lost(target) - before
    }
    return { world, target, strikes }
  }

  test.each([undefined, 'hoiLoi' as const])('lần Thiên Tế Tấn Lôi thứ ba vào cùng địch gây thêm sát thương %s', (variant) => {
    const { strikes } = setup(variant)
    const plain = strikes()
    expect(strikes()).toBeCloseTo(plain)
    const boosted = strikes()
    expect(boosted).toBeGreaterThan(plain)
    for (let count = 0; count < 2; count++) expect(strikes()).toBeCloseTo(plain)
    expect(strikes()).toBeCloseTo(boosted)
  })

  test('phần thêm bằng đòn tia đầu', () => {
    const world = armed('tuDien', { skills: [['lienLoi']] })
    const target = dummy(world, 0, 60)
    cast(world, castChain)
    const plain = lost(target)
    cast(world, castChain)
    cast(world, castChain)
    expect(lost(target)).toBeCloseTo(plain * (3 + MANUAL_TUNING.tuDien.scale))
  })

  test('đổi địch thì đếm lại', () => {
    const { world, target, strikes } = setup()
    const plain = strikes()
    strikes()
    const nearer = dummy(world, 0, 30)
    cast(world, castChain)
    nearer.dead = true
    expect(strikes()).toBeCloseTo(plain)
    expect(strikes()).toBeCloseTo(plain)
    expect(strikes()).toBeGreaterThan(plain)
    expect(target.dead).toBe(false)
  })

  test('đánh hụt thì đếm lại', () => {
    const { target, strikes } = setup()
    const plain = strikes()
    strikes()
    target.y += 2000
    strikes()
    target.y -= 2000
    expect(strikes()).toBeCloseTo(plain)
    expect(strikes()).toBeCloseTo(plain)
    expect(strikes()).toBeGreaterThan(plain)
  })

  test('nhát lặp của Song Đao không tính', () => {
    const { world, strikes } = setup()
    const plain = strikes()
    strikes()
    cast(world, castChain, repeatOf(world.skills[0]))
    expect(strikes()).toBeGreaterThan(plain)
  })
})

describe('Lôi Cương', () => {
  const setup = (count: number) => {
    const world = armed('loiCuong', { skills: [['loiTrong']] })
    const enemies = Array.from({ length: count }, (_, index) => dummy(world, index * 30, 60))
    return { world, enemies, ward: MANUAL_TUNING.loiCuong.share * world.hero.maxHp }
  }

  test('sóng trúng ba địch thì được khiên tạm, không cộng dồn', () => {
    const { world, ward } = setup(3)
    cast(world, castNova)
    expect(world.hero.ward).toBeCloseTo(ward)
    cast(world, castNova)
    expect(world.hero.ward).toBeCloseTo(ward)
    expect(world.hero.shield).toBe(0)
  })

  test('hai địch thì không, một trùm thì có', () => {
    const { world, ward } = setup(2)
    cast(world, castNova)
    expect(world.hero.ward).toBe(0)
    spawnBoss(world, 'traiChu', world.hero.x, world.hero.y - 60)
    cast(world, castNova)
    expect(world.hero.ward).toBeCloseTo(ward)
  })

  test('sóng lặp không tạo khiên', () => {
    const { world } = setup(3)
    cast(world, castNova, repeatOf(world.skills[0]))
    expect(world.hero.ward).toBe(0)
  })

  test('khiên tạm đỡ trước, hết giờ không mất khiên trang bị', () => {
    const { world, enemies, ward } = setup(3)
    cast(world, castNova)
    enemies.forEach((enemy) => (enemy.dead = true))
    world.cooldowns = [999]
    world.hero.shield = 50
    const full = world.hero.hp
    damageHero(world, 5, null)
    expect(world.hero.ward).toBeLessThan(ward)
    expect(world.hero.shield).toBe(50)
    record(world, MANUAL_TUNING.loiCuong.duration - 0.1)
    expect(world.hero.ward).toBeGreaterThan(0)
    record(world, 0.2)
    expect(world.hero.ward).toBe(0)
    expect(world.hero.shield).toBe(50)
    expect(world.hero.hp).toBe(full)
  })

  test('đòn vượt khiên tạm ăn tiếp vào khiên rồi máu', () => {
    const { world } = setup(3)
    cast(world, castNova)
    world.hero.shield = 5
    const total = world.hero.ward + world.hero.shield
    damageHero(world, total + 40, null)
    expect(world.hero.ward).toBe(0)
    expect(world.hero.shield).toBe(0)
    expect(world.hero.hp).toBeLessThan(world.hero.maxHp)
  })
})

describe('Phù Dẫn', () => {
  const setup = () => {
    const world = armed('phuDan', { skills: [['tranPhu']] })
    const struck = dummy(world, 0, 100)
    const around = dummy(world, 95, 100)
    const far = dummy(world, 250, 100)
    const land = (skill = world.skills[0], x = struck.x, y = struck.y) => {
      world.grid.rebuild(world.enemies)
      landStrikes(world, skill, [{ x, y }], 75, newCast())
    }
    return { world, struck, around, far, land }
  }

  test('phù trúng địch làm chậm quanh điểm chạm', () => {
    const { around, far, land } = setup()
    land()
    expect(lost(around)).toBe(0)
    expect(around.slowTime).toBeGreaterThan(0)
    expect(around.slowFactor).toBeCloseTo(1 - MANUAL_TUNING.phuDan.power)
    expect(far.slowTime).toBe(0)
  })

  test('phù đánh hụt hoặc lặp thì không làm chậm', () => {
    const { world, struck, around, land } = setup()
    struck.dead = true
    land()
    expect(around.slowTime).toBe(0)
    struck.dead = false
    land(repeatOf(world.skills[0]))
    expect(around.slowTime).toBe(0)
  })

  test('phù bẫy của Bùa Bay nổ trễ vẫn làm chậm', () => {
    const world = armed('phuDan', { skills: [['tranPhu', 4, 'buaBay']] })
    cast(world, castStrike)
    world.cooldowns = [999]
    const [trap] = world.fields
    const [x, y] = [trap.x - world.hero.x, trap.y - world.hero.y]
    dummy(world, x, y)
    const around = dummy(world, x + 95, y)
    record(world, 1)
    expect(around.slowTime).toBeGreaterThan(0)
  })
})

describe('Thiên Uy', () => {
  const setup = (variant?: VariantId) => {
    const world = armed(['thienUy', 'nguLoi'], { skills: [['thienKiep', 4, variant]] })
    const weak = dummy(world, -200, 40, 5_000)
    const strong = dummy(world, 200, 40, 9_000)
    return { world, weak, strong }
  }

  test.each([undefined, 'muaSet', 'truyKich', 'loiTran'] as const)('Lôi Động Cửu Thiên gọi một tia vào địch nhiều máu nhất %s', (variant) => {
    const { world, strong } = setup(variant)
    const bolts = skyBolts(world)
    expect(bolts).toMatchObject([{ x: strong.x, y: strong.y }])
    expect(lost(strong)).toBeGreaterThan(0)
  })

  test('tia phụ không kích bí kíp khác', () => {
    const { world, weak } = setup('truyKich')
    skyBolts(world)
    expect(world.manual.hits).toBe(0)
    expect(lost(weak)).toBe(0)
  })

  test('nhát lặp hoặc không thấy địch thì không gọi', () => {
    const { world, weak, strong } = setup()
    expect(skyBolts(world, repeatOf(world.skills[0]))).toEqual([])
    weak.x += 2000
    strong.x += 2000
    expect(skyBolts(world)).toEqual([])
  })
})

describe('Hành Vân', () => {
  const RIGHT: Input = { ...IDLE, x: 1 }

  function stride(world: World, input: Input = RIGHT) {
    const { x } = world.hero
    stepWorld(world, input)
    return world.hero.x - x
  }

  function afterDash(world: World) {
    stride(world, { ...RIGHT, dash: true })
    for (let step = 1; step < Math.round(0.2 / STEP); step++) stride(world)
    return stride(world)
  }

  test('hết lướt thì chạy nhanh một lúc rồi về bình thường', () => {
    const world = armed('hanhVan')
    const { speed } = world.build.stats
    const { bonus, duration } = MANUAL_TUNING.hanhVan
    expect(stride(world)).toBeCloseTo(speed * STEP)
    expect(afterDash(world)).toBeCloseTo(speed * (1 + bonus) * STEP)
    for (let step = 1; step < Math.round(duration / STEP); step++) stride(world)
    expect(stride(world)).toBeCloseTo(speed * STEP)
  })

  test('chạy nhanh không kéo dài miễn sát thương', () => {
    const world = armed('hanhVan')
    afterDash(world)
    damageHero(world, 20, null)
    expect(world.hero.hp).toBeLessThan(world.hero.maxHp)
  })

  test('không có bí kíp thì lướt xong chạy như cũ', () => {
    const world = armed('nguLoi')
    expect(afterDash(world)).toBeCloseTo(world.build.stats.speed * STEP)
  })
})

describe('Dư Lực', () => {
  const setup = () => {
    const world = armed('duLuc')
    world.buffs = [readySlot({ id: 'tuLoi', level: 1 }), readySlot({ id: 'trongTran', level: 1 })]
    world.hero.hp = world.hero.maxHp - 100
    const press = (side: 0 | 1) => stepWorld(world, { ...IDLE, buffs: side === 0 ? [true, false] : [false, true] })
    return { world, press }
  }

  test('bật buff hồi một phần máu đã mất, hai phím chung hồi', () => {
    const { world, press } = setup()
    const { share, cooldown } = MANUAL_TUNING.duLuc
    press(0)
    const healed = world.hero.maxHp - 100 + 100 * share
    expect(world.hero.hp).toBeCloseTo(healed)
    press(1)
    expect(world.hero.hp).toBeCloseTo(healed)
    world.time += cooldown
    press(0)
    expect(world.hero.hp).toBeCloseTo(healed)
    world.buffs[0]!.cooldown = 0
    press(0)
    expect(world.hero.hp).toBeCloseTo(healed + (world.hero.maxHp - healed) * share)
  })

  test('đầy máu thì không tốn lượt hồi', () => {
    const { world, press } = setup()
    world.hero.hp = world.hero.maxHp
    press(0)
    world.hero.hp = world.hero.maxHp - 100
    press(1)
    expect(world.hero.hp).toBeGreaterThan(world.hero.maxHp - 100)
  })
})
