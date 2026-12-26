import { describe, expect, test } from 'vitest'
import type { RelicId } from '../../src/data/types'
import { DEN_HONG_CHAM, SONG_DAO } from '../../src/data/relics'
import { strikeEnemy } from '../../src/sim/combat'
import { repeatOf } from '../../src/sim/cast'
import type { Enemy } from '../../src/sim/enemies'
import { stepWorld, type SimEvent, type World } from '../../src/sim/world'
import { armedWorld, dummy, record, type Loadout } from './arena'
import { IDLE } from './setup'

function wielding(relics: RelicId[], loadout: Loadout = {}, roll = 0): World {
  const world = armedWorld({ character: 'truongCo', neigong: null, skills: [['lienLoi']], ...loadout })
  world.relics = relics
  world.rng = { ...world.rng, next: () => roll }
  world.hero.aim.target = { x: world.hero.x, y: world.hero.y + 100 }
  return world
}

function strike(world: World, enemy: Enemy, extra: { secondary?: boolean; burst?: boolean } = {}) {
  world.grid.rebuild(world.enemies)
  strikeEnemy(world, enemy, { skill: world.skills[0], damage: 0, ...extra })
}

function castOnce(world: World): SimEvent[] {
  stepWorld(world, IDLE)
  world.cooldowns.fill(Number.POSITIVE_INFINITY)
  return [...world.events]
}

const hold = (world: World) => world.cooldowns.fill(Number.POSITIVE_INFINITY)
const lost = (enemy: Enemy) => enemy.maxHp - enemy.hp
const count = (events: readonly SimEvent[], type: SimEvent['type']) => events.filter((event) => event.type === type).length
const needles = (world: World) => world.shots.filter((shot) => shot.owner === 'hero' && shot.raw)

describe('Đèn Hồng Châm', () => {
  test('kết liễu trực tiếp bắn vòng kim, kim hạ thêm địch mà không bắn tiếp', () => {
    const world = wielding(['denHongCham'])
    hold(world)
    const victim = dummy(world, 0, 60, 1)
    const neighbour = dummy(world, 40, 60, 1)
    const beyond = dummy(world, 80, 60)
    strike(world, victim)
    expect(needles(world)).toHaveLength(DEN_HONG_CHAM.needles)
    const events = record(world, 1)

    expect(neighbour.dead).toBe(true)
    expect(world.kills).toBe(2)
    expect(count(events, 'enemyDeath')).toBe(1)
    expect(lost(beyond)).toBe(0)
    expect(needles(world)).toHaveLength(0)
  })

  test('kim gây một phần sát thương đòn kết liễu, không kích bí kíp', () => {
    const world = wielding(['denHongCham'], { manuals: ['nguLoi'] })
    hold(world)
    const victim = dummy(world, 0, 60, 1)
    const near = dummy(world, 40, 60)
    strike(world, victim)
    const blow = victim.lastHit
    record(world, 1)

    expect(lost(near)).toBeCloseTo(blow * DEN_HONG_CHAM.share)
    expect(world.manual.hits).toBe(1)
  })

  test.each([{ secondary: true }, { burst: true }])('đòn phụ hạ địch thì không bắn %o', (extra) => {
    const world = wielding(['denHongCham'])
    strike(world, dummy(world, 0, 60, 1), extra)

    expect(world.kills).toBe(1)
    expect(needles(world)).toHaveLength(0)
  })

  test('tia bí kíp kết liễu sau đòn chính chưa hạ thì không bắn', () => {
    const world = wielding(['denHongCham'], { manuals: ['nguLoi'] })
    const enemy = dummy(world, 0, 60)
    for (let hit = 1; hit <= 4; hit++) strike(world, enemy)
    enemy.hp = (lost(enemy) / 4) * 1.2
    strike(world, enemy)

    expect(enemy.dead).toBe(true)
    expect(needles(world)).toHaveLength(0)
  })

  test('trượt tỉ lệ hoặc không sở hữu thì không bắn', () => {
    for (const world of [wielding(['denHongCham'], {}, DEN_HONG_CHAM.chance), wielding([])]) {
      strike(world, dummy(world, 0, 60, 1))
      expect(needles(world)).toHaveLength(0)
    }
  })
})

describe('Song Đao Khuyết', () => {
  const casts = (world: World) => count(castOnce(world), 'cast')

  test.each(['lienLoi', 'loiTrong', 'tranPhu', 'thienKiep'])('lặp đúng một lần %s khi đủ tỉ lệ', (skillId) => {
    const armed = (relics: RelicId[], roll: number) => {
      const world = wielding(relics, { skills: [[skillId]] }, roll)
      dummy(world, 0, 100)
      return world
    }
    expect(casts(armed(['songDaoKhuyet'], 0))).toBe(2)
    expect(casts(armed(['songDaoKhuyet'], SONG_DAO.chance))).toBe(1)
    expect(casts(armed([], 0))).toBe(1)
  })

  test('chiêu không thi triển được thì không lặp', () => {
    const world = wielding(['songDaoKhuyet'], { skills: [['thienKiep', 4, 'truyKich']] })

    expect(casts(world)).toBe(0)
  })

  test.each(['linhMoc', 'goiUng'])('không lặp chiêu duy trì %s', (skillId) => {
    const world = wielding(['songDaoKhuyet'], { skills: [[skillId]] })

    expect(casts(world)).toBe(1)
  })

  test('lặp chiêu tốn máu không trừ máu lần hai', () => {
    const spent = (relics: RelicId[]) => {
      const world = wielding(relics, { skills: [['nhienHuyet']] })
      dummy(world, 0, 40)
      castOnce(world)
      return world.hero.maxHp - world.hero.hp
    }
    expect(spent(['songDaoKhuyet'])).toBe(spent([]))
  })

  test('đòn lặp gây sát thương thật nhưng không kích bí kíp, không kích ấn hay thưởng bộ', () => {
    const world = wielding(['songDaoKhuyet'], { manuals: ['nguLoi', 'thienNhan'] })
    const enemy = dummy(world, 0, 60)
    castOnce(world)
    expect(lost(enemy)).toBeGreaterThan(0)
    expect(world.manual.hits).toBe(1)

    const geared = wielding([], { gear: ['chuongGioDong', 'aoBongDay', 'khanMatMeo', 'xaCapVai'] })
    geared.build.stats.crit = 1
    const target = dummy(geared, 0, 60)
    target.markTime = 4
    strikeEnemy(geared, target, { skill: repeatOf({ skillId: 'loiTrong', level: 1 }), damage: 0 })
    expect(lost(target)).toBeGreaterThan(0)
    expect(target.markTime).toBe(4)
    expect(geared.gear.boltReadyAt).toBe(0)
  })

  test('lặp Cuồng Phong Sậu Điện không thêm Dư Âm hay sóng ngược', () => {
    const world = wielding(['songDaoKhuyet'], { skills: [['loiTrong']], manuals: ['amDuong'] })
    world.build.perks = { duAm: 1 }
    dummy(world, 0, 60)
    const events = castOnce(world)
    const echoes = world.echoes.length

    expect(count(events, 'cast')).toBe(2)
    expect(echoes).toBe(2)
    record(world, 2)
    expect(world.echoes).toHaveLength(0)
  })

  test('lặp Thiên Lôi Chấn Nhạc không gọi thêm Dẫn Lôi', () => {
    const bolts = (relics: RelicId[]) => {
      const world = wielding(relics, { skills: [['tranPhu']] })
      world.build.perks = { danLoi: 1 }
      const enemy = dummy(world, 0, 100)
      const events = castOnce(world)
      return { bolts: count(events, 'skyBolt'), damage: lost(enemy) }
    }
    const single = bolts([])
    const double = bolts(['songDaoKhuyet'])

    expect(single.bolts).toBeGreaterThan(0)
    expect(double.bolts).toBe(single.bolts)
    expect(double.damage).toBeGreaterThan(single.damage)
  })

  test('bẫy lặp nổ trễ vẫn là đòn phụ, không đẩy mất bẫy chính', () => {
    const sprung = (relics: RelicId[]) => {
      const world = wielding(relics, { skills: [['tranPhu', 7, 'buaBay']], manuals: ['nguLoi'] })
      world.build.perks = { danLoi: 1 }
      castOnce(world)
      const traps = world.fields.length
      const enemy = dummy(world, 0, 100)
      const events = record(world, 1)
      return { traps, hits: world.manual.hits, bolts: count(events, 'skyBolt'), damage: lost(enemy) }
    }
    const single = sprung([])
    const double = sprung(['songDaoKhuyet'])

    expect(single.traps).toBe(2)
    expect(double.traps).toBe(4)
    expect(single.hits).toBeGreaterThan(0)
    expect(single.bolts).toBeGreaterThan(0)
    expect(double.hits).toBe(single.hits)
    expect(double.bolts).toBe(single.bolts)
    expect(double.damage).toBeGreaterThan(single.damage)
  })

  test('sét Truy Kích lặp đánh trễ không tính vào bí kíp', () => {
    const hunted = (relics: RelicId[]) => {
      const world = wielding(relics, { skills: [['thienKiep', 4, 'truyKich']], manuals: ['nguLoi'] })
      const enemy = dummy(world, 0, 60)
      castOnce(world)
      record(world, 2)
      return { hits: world.manual.hits, damage: lost(enemy) }
    }
    const single = hunted([])
    const double = hunted(['songDaoKhuyet'])

    expect(double.hits).toBe(single.hits)
    expect(double.damage).toBeGreaterThan(single.damage)
  })

  test('đòn lặp hạ địch chỉ tính một mạng, một phần thưởng, không bắn vòng kim', () => {
    const world = wielding(['songDaoKhuyet', 'denHongCham'])
    const enemy = dummy(world, 0, 60)
    castOnce(world)
    const blow = lost(enemy) / 2
    world.shots = []
    enemy.hp = blow * 1.5
    world.coins = []
    world.kills = 0
    world.expGained = 0
    hold(world)
    world.cooldowns[0] = 0
    castOnce(world)

    expect(enemy.dead).toBe(true)
    expect(world.kills).toBe(1)
    expect(world.expGained).toBe(enemy.exp)
    expect(world.coins.reduce((total, coin) => total + coin.value, 0)).toBe(enemy.coins)
    expect(needles(world)).toHaveLength(0)
  })
})
