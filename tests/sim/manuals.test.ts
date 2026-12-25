import { describe, expect, test } from 'vitest'
import { MANUAL_TUNING, MANUALS, type ManualId } from '../../src/data/manuals'
import type { Learned } from '../../src/rules/tree'
import { strikeEnemy } from '../../src/sim/combat'
import { chooseManual, drawManuals, finishWave, nextWave, reroll, startRun, startTraining, type Run } from '../../src/sim/run'
import { markEnemy } from '../../src/sim/variants'
import { STEP, stepWorld, type SimEvent, type World } from '../../src/sim/world'
import { armedWorld, dummy, record, type Loadout } from './arena'
import { clearedWorld, inShop } from './runs'
import { IDLE } from './setup'

const EVERYTHING: Learned = { root: 1, skillA: 1, skillB: 1, ultimate: 1 }
const ALL_IDS = MANUALS.map((manual) => manual.id)

const clearedAt = (wave: number, overrides: Partial<Run> = {}) => {
  const run = { ...startRun('truongCo', 'chinhTong', 7), wave, ...overrides }
  return finishWave(run, clearedWorld(run))
}

describe('mời bí kíp giữa các màn', () => {
  test('sau màn 2 và màn 4 mời ba bí kíp khác nhau', () => {
    for (const wave of [2, 4]) {
      const rest = clearedAt(wave, { learned: EVERYTHING })
      expect(new Set(rest.manualOffer).size).toBe(3)
      expect(rest.manuals).toEqual([])
    }
  })

  test('màn khác, thua, hết ải và luyện chiêu thì không mời', () => {
    for (const wave of [1, 3]) expect(clearedAt(wave).manualOffer).toEqual([])
    expect(clearedAt(5).phase).toBe('stageEnd')
    expect(clearedAt(5).manualOffer).toEqual([])
    const lost = { ...startRun('truongCo', 'chinhTong', 7), wave: 2 }
    const world = clearedWorld(lost)
    world.status = 'dead'
    expect(finishWave(lost, world).manualOffer).toEqual([])
    expect(startTraining('truongCo', 7).manualOffer).toEqual([])
  })

  test('cùng seed cho cùng lời mời, rút không đổi hàng trong tiệm', () => {
    const first = clearedAt(2, { learned: EVERYTHING })
    expect(clearedAt(2, { learned: EVERYTHING })).toEqual(first)
    expect(drawManuals(first)).toEqual(first.manualOffer)
  })

  test('đổi hàng không rút lại lời mời', () => {
    const rest = inShop({ wave: 2, gold: 1000, learned: EVERYTHING })
    const offered = { ...rest, manualOffer: drawManuals(rest) }
    expect(reroll(offered)!.manualOffer).toEqual(offered.manualOffer)
  })

  test('chọn đúng một lần, phải chọn rồi mới vào màn mới', () => {
    const rest = clearedAt(2, { learned: EVERYTHING })
    expect(nextWave(rest)).toBe(rest)
    const [first, second] = rest.manualOffer
    const next = chooseManual(rest, first)!
    expect(next.manuals).toEqual([first])
    expect(next.manualOffer).toEqual([])
    expect(chooseManual(next, second)).toBeNull()
    expect(nextWave(next).wave).toBe(3)
    expect(chooseManual(rest, ALL_IDS.find((id) => !rest.manualOffer.includes(id))!)).toBeNull()
  })

  test('chỉ mời bí kíp dùng được', () => {
    const only = seeds({})
    expect([...new Set(only)].sort()).toEqual(['hanhVan', 'nguLoi', 'phongLoiBo', 'tuDien', 'vanQuan'])
    expect(chooseManual({ ...inShop({ wave: 2 }), manualOffer: ['amDuong'] }, 'amDuong')).toBeNull()

    const drum = { learned: { root: 1, skillA: 1 }, wave: 2 }
    const offered = new Set(seeds(drum))
    expect(offered.has('amDuong')).toBe(true)
    expect(offered.has('thienNhan')).toBe(true)
    expect(offered.has('diHoa')).toBe(false)
    expect(new Set(seeds({ ...drum, variants: { root: 'loiAn' } })).has('diHoa')).toBe(true)
    expect(new Set(seeds({ learned: { root: 1 }, variants: { root: 'loiAn' } })).has('diHoa')).toBe(false)
  })

  test('còn một bí kíp dùng được thì chỉ mời một, hết thì bỏ qua', () => {
    const taken: ManualId[] = ['nguLoi', 'vanQuan', 'tuDien', 'hanhVan']
    expect(clearedAt(4, { manuals: taken }).manualOffer).toEqual(['phongLoiBo'])
    const empty = clearedAt(4, { manuals: [...taken, 'phongLoiBo'] })
    expect(empty.manualOffer).toEqual([])
    expect(nextWave(empty).wave).toBe(5)
  })
})

function seeds(overrides: Partial<Run>): ManualId[] {
  return Array.from({ length: 30 }, (_, seed) => drawManuals(inShop({ ...overrides, seed }))).flat()
}

const armed = (manual: ManualId, loadout: Loadout = {}) =>
  armedWorld({ character: 'truongCo', neigong: null, manuals: [manual], skills: [['lienLoi']], ...loadout })

const strike = (world: World, enemy: ReturnType<typeof dummy>, slot = 0, extra: { secondary?: boolean; burst?: boolean } = {}) => {
  world.events.length = 0
  world.grid.rebuild(world.enemies)
  strikeEnemy(world, enemy, { skill: world.skills[slot], damage: 0, ...extra })
  return world.events
}

const lost = (enemy: ReturnType<typeof dummy>) => enemy.maxHp - enemy.hp

const count = (events: readonly SimEvent[], type: SimEvent['type']) => events.filter((event) => event.type === type).length

describe('Ngũ Lôi Oanh Đỉnh', () => {
  test('mỗi đòn chiêu thứ năm gọi một tia sét theo sát thương đòn đó', () => {
    const world = armed('nguLoi')
    const enemy = dummy(world, 0, 60)
    for (let hit = 1; hit <= 4; hit++) expect(count(strike(world, enemy), 'skyBolt')).toBe(0)
    const before = lost(enemy)
    expect(count(strike(world, enemy), 'skyBolt')).toBe(1)
    expect(lost(enemy) - before).toBeCloseTo((before / 4) * (1 + MANUAL_TUNING.nguLoi.scale))
    for (let hit = 1; hit <= 4; hit++) expect(count(strike(world, enemy), 'skyBolt')).toBe(0)
    expect(count(strike(world, enemy), 'skyBolt')).toBe(1)
  })

  test('đòn phụ và vụ nổ không tính', () => {
    const world = armed('nguLoi')
    const enemy = dummy(world, 0, 60)
    for (let hit = 0; hit < 10; hit++) {
      expect(count(strike(world, enemy, 0, { secondary: true }), 'skyBolt')).toBe(0)
      expect(count(strike(world, enemy, 0, { burst: true }), 'skyBolt')).toBe(0)
    }
  })

  test('đòn thứ năm kết liễu thì sét đánh địch gần đó', () => {
    const world = armed('nguLoi')
    const victim = dummy(world, 0, 60)
    const near = dummy(world, 60, 60)
    for (let hit = 1; hit <= 4; hit++) strike(world, victim)
    victim.hp = 1
    expect(count(strike(world, victim), 'skyBolt')).toBe(1)
    expect(lost(near)).toBeGreaterThan(0)
  })
})

describe('Lôi Đình Vạn Quân', () => {
  test('chí mạng phân tia sang hai địch gần nhất, tia phụ không phân tiếp', () => {
    const world = armed('vanQuan')
    world.build.stats.crit = 1
    const [target, near, middle, third] = [0, 30, 50, 80].map((dx) => dummy(world, dx, 60))
    const events = strike(world, target)
    expect(lost(near)).toBeCloseTo(lost(target) * MANUAL_TUNING.vanQuan.scale)
    expect(lost(middle)).toBeCloseTo(lost(near))
    expect(lost(third)).toBe(0)
    expect(count(events, 'enemyHit')).toBe(3)
    expect(count(events, 'arc')).toBe(1)
  })

  test('không chí mạng hoặc đòn phụ thì không phân tia', () => {
    const world = armed('vanQuan')
    const [target, near] = [0, 30].map((dx) => dummy(world, dx, 60))
    strike(world, target)
    world.build.stats.crit = 1
    strike(world, target, 0, { secondary: true })
    expect(lost(near)).toBe(0)
  })
})

describe('Phong Lôi Bộ', () => {
  function dashThrough(world: World, hero = world.hero) {
    world.cooldowns = world.cooldowns.map(() => 999)
    const enemy = dummy(world, 0, 50)
    const events: SimEvent[] = []
    stepWorld(world, { ...IDLE, y: 1, dash: true })
    events.push(...world.events)
    for (let step = 0; step < Math.round(1.5 / STEP); step++) {
      stepWorld(world, IDLE)
      events.push(...world.events)
    }
    return { enemy, events, hero }
  }

  test('lướt để lại điện đánh mỗi địch một lần trong cả cú lướt', () => {
    const { enemy, events } = dashThrough(armed('phongLoiBo'))
    expect(count(events, 'enemyHit')).toBe(1)
    expect(lost(enemy)).toBeGreaterThan(0)
  })

  test('vệt điện tự tắt', () => {
    const world = armed('phongLoiBo')
    dashThrough(world)
    expect(world.fields).toEqual([])
  })

  test('không có bí kíp thì lướt không gây sát thương', () => {
    expect(lost(dashThrough(armed('nguLoi')).enemy)).toBe(0)
  })
})

describe('Di Hoa Tiếp Mộc', () => {
  const marked = (world: World, dx: number, hp?: number) => {
    const enemy = dummy(world, dx, 60, hp)
    markEnemy(enemy)
    return enemy
  }

  test('đòn chính hạ địch mang ấn thì ấn chuyển sang một địch gần đó', () => {
    const world = armed('diHoa', { skills: [['lienLoi', 4, 'loiAn']] })
    world.cooldowns = [999]
    const victim = marked(world, 0, 1)
    const near = dummy(world, 40, 60)
    const far = dummy(world, 400, 60)
    strike(world, victim)
    stepWorld(world, IDLE)
    expect(near.markTime).toBeGreaterThan(0)
    expect(far.markTime).toBe(0)
  })

  test.each([{ secondary: true }, { burst: true }])('đòn phụ hoặc vụ nổ hạ địch thì không chuyển ấn %o', (extra) => {
    const world = armed('diHoa', { skills: [['lienLoi', 4, 'loiAn']] })
    world.cooldowns = [999]
    const victim = marked(world, 0, 1)
    const near = dummy(world, 40, 60)
    strike(world, victim, 0, extra)
    stepWorld(world, IDLE)
    expect(victim.dead).toBe(true)
    expect(near.markTime).toBe(0)
  })

  test('ấn đã kích nổ thì không chuyển', () => {
    const world = armed('diHoa', { skills: [['lienLoi', 4, 'loiAn'], ['loiTrong']] })
    world.cooldowns = [999, 999]
    const victim = marked(world, 0, 1)
    const near = dummy(world, 110, 60)
    strike(world, victim, 1)
    stepWorld(world, IDLE)
    expect(near.markTime).toBe(0)
  })
  test('tia Ngũ Lôi kết liễu sau đòn chính thì không chuyển ấn', () => {
    const world = armed('diHoa', { skills: [['lienLoi', 4, 'loiAn']], manuals: ['nguLoi', 'diHoa'] })
    world.build.stats.crit = 0
    const victim = marked(world, 0)
    const near = dummy(world, 40, 60)
    for (let hit = 1; hit <= 4; hit++) strike(world, victim)
    victim.hp = (lost(victim) / 4) * (1 + MANUAL_TUNING.nguLoi.scale / 2)
    expect(count(strike(world, victim), 'skyBolt')).toBe(1)
    expect(victim.dead).toBe(true)
    expect(near.markTime).toBe(0)
  })

  test('vụ nổ Thiên Nhân kết liễu sau đòn chính thì không chuyển ấn', () => {
    const world = armed('diHoa', { skills: [['lienLoi', 4, 'loiAn'], ['loiTrong']], manuals: ['thienNhan', 'diHoa'] })
    world.build.stats.crit = 0
    const probe = dummy(world, 0, -60)
    strike(world, probe)
    const victim = dummy(world, 0, 60)
    strike(world, victim, 1)
    const near = dummy(world, 40, victim.y - world.hero.y)
    markEnemy(victim)
    victim.hp = lost(probe) * (1 + MANUAL_TUNING.thienNhan.scale / 2)
    expect(count(strike(world, victim), 'explosion')).toBe(1)
    expect(victim.dead).toBe(true)
    expect(near.markTime).toBe(0)
  })
})

describe('Âm Dương Đảo Chuyển', () => {
  const drum = (manual: ManualId, variant?: 'hutVao') => {
    const world = armed(manual, { skills: [['loiTrong', 4, variant]] })
    const enemy = dummy(world, 0, 100)
    stepWorld(world, IDLE)
    world.cooldowns = [999]
    return { world, enemy }
  }

  test('sau sóng trống có một sóng ngược kéo địch vào, sát thương nhỏ hơn', () => {
    const { world, enemy } = drum('amDuong')
    const first = lost(enemy)
    const gap = enemy.y - world.hero.y
    const events = record(world, 1)
    expect(events.filter((event) => event.type === 'cast').map((event) => event.variant)).toEqual(['hutVao'])
    expect(enemy.y - world.hero.y).toBeLessThan(gap)
    expect(lost(enemy) - first).toBeCloseTo(first * MANUAL_TUNING.amDuong.scale)
    expect(record(world, 1).filter((event) => event.type === 'cast')).toEqual([])
  })

  test('sóng Hút Vào thì sóng ngược đẩy ra', () => {
    const { world, enemy } = drum('amDuong', 'hutVao')
    const gap = enemy.y - world.hero.y
    record(world, 1)
    expect(enemy.y - world.hero.y).toBeGreaterThan(gap)
  })

  test('không có bí kíp thì chỉ một sóng', () => {
    const { world } = drum('nguLoi')
    expect(record(world, 1).filter((event) => event.type === 'cast')).toEqual([])
  })
})

describe('Thiên Nhân Hợp Nhất', () => {
  const pair = () => {
    const world = armed('thienNhan', { skills: [['lienLoi'], ['loiTrong']] })
    const target = dummy(world, 0, 60)
    const near = dummy(world, 30, 60)
    return { world, target, near }
  }

  test('hai chiêu khác nhau cùng trúng một địch thì nổ lan, rồi hồi', () => {
    const { world, target, near } = pair()
    strike(world, target, 0)
    strike(world, target, 0)
    expect(lost(near)).toBe(0)
    const events = strike(world, target, 1)
    expect(count(events, 'explosion')).toBe(1)
    const splash = lost(near)
    expect(splash).toBeGreaterThan(0)
    expect(count(strike(world, target, 0), 'explosion')).toBe(0)
    world.time += MANUAL_TUNING.thienNhan.cooldown
    strike(world, target, 1)
    expect(count(strike(world, target, 0), 'explosion')).toBe(1)
  })

  test('cách nhau quá lâu hoặc đòn phụ thì không tính', () => {
    const { world, target, near } = pair()
    strike(world, target, 0)
    world.time += MANUAL_TUNING.thienNhan.window + STEP
    strike(world, target, 1)
    strike(world, target, 0, { secondary: true })
    expect(lost(near)).toBe(0)
  })
})
