import { describe, expect, test } from 'vitest'
import { GEAR_EFFECT_TUNING, GEAR_SETS } from '../../src/data/gearSets'
import { markEnemy } from '../../src/sim/variants'
import type { Enemy } from '../../src/sim/enemies'
import { damageHero, strikeEnemy } from '../../src/sim/combat'
import { newCast } from '../../src/sim/cast'
import { stepWorld, type World } from '../../src/sim/world'
import { armedWorld, damageDone, dummy, record, surround } from './arena'
import { IDLE } from './setup'

const [thienLoi, huyenVu] = GEAR_SETS
const pieces = (set: (typeof GEAR_SETS)[number], count: number) => [...set.pieceIds.slice(0, count)]

const equipped = (gear: string[], extra: Parameters<typeof armedWorld>[0] = {}): World =>
  armedWorld({ character: 'truongCo', neigong: null, gear, ...extra })

const strike = (world: World, enemy: Enemy, skillId = 'lienLoi') => {
  strikeEnemy(world, enemy, { skill: { skillId, level: 1 }, damage: 0, cast: newCast() })
}

const boltsIn = (world: World) => world.events.filter((event) => event.type === 'skyBolt').length

describe('Thiên Lôi', () => {
  test('2 món tăng sát thương chiêu Huyền Lôi, không đổi chiêu khác', () => {
    const hit = (gear: string[], skillId: string) => {
      const world = equipped(gear)
      world.build.stats.damage = 100
      const enemy = dummy(world, 40, 0)
      strike(world, enemy, skillId)
      return damageDone([enemy])
    }
    const two = pieces(thienLoi, 2)
    const bonus = 1 + GEAR_EFFECT_TUNING.dienManh.bonus
    expect(hit(two, 'lienLoi') / hit([two[0]], 'lienLoi')).toBeCloseTo(bonus)
    expect(hit(two, 'lacChuy') / hit([two[0]], 'lacChuy')).toBeCloseTo(1)
  })

  test('3 món cho sét nảy thêm một địch', () => {
    const hits = (count: number) => {
      const world = equipped(pieces(thienLoi, count), { skills: [['lienLoi', 1]] })
      const enemies = surround(world)
      stepWorld(world, IDLE)
      return enemies.filter((enemy) => enemy.hp < enemy.maxHp).length
    }
    expect(hits(3) - hits(2)).toBe(GEAR_EFFECT_TUNING.sietNay.bounces)
  })

  test('4 món: chí mạng gọi sét, có hồi chiêu', () => {
    const world = equipped(pieces(thienLoi, 4))
    world.build.stats.crit = 1
    const enemy = dummy(world, 40, 0)
    world.events.length = 0
    strike(world, enemy)
    expect(boltsIn(world)).toBe(1)
    const [struck] = world.events.filter((event) => event.type === 'enemyHit')
    const bolt = world.events.filter((event) => event.type === 'enemyHit')[1]
    expect(bolt.amount).toBeCloseTo(struck.amount * GEAR_EFFECT_TUNING.loiKich.share)
    strike(world, enemy)
    expect(boltsIn(world)).toBe(1)
    world.time += GEAR_EFFECT_TUNING.loiKich.cooldown
    strike(world, enemy)
    expect(boltsIn(world)).toBe(2)
  })

  test('sét phụ không chuyển ấn Di Hoa và không kích bí kíp', () => {
    const world = equipped(pieces(thienLoi, 4), { manuals: ['diHoa', 'nguLoi'] })
    world.build.stats.crit = 1
    const victim = dummy(world, 40, 0)
    const marked = dummy(world, 60, 0, 1)
    const bystander = dummy(world, 80, 0)
    markEnemy(marked)
    victim.hp = 1
    world.grid.rebuild(world.enemies)
    strike(world, victim)
    expect(marked.dead).toBe(true)
    expect(bystander.markTime).toBe(0)
    expect(world.manual.hits).toBe(1)
  })

  test('5 món: Thiên Lôi Giáng Thế định kỳ giáng sét nhiều địch', () => {
    const world = equipped(pieces(thienLoi, 5))
    const enemies = surround(world, 10)
    const events = record(world, GEAR_EFFECT_TUNING.giangThe.every + 0.2)
    expect(events.filter((event) => event.type === 'skyBolt')).toHaveLength(GEAR_EFFECT_TUNING.giangThe.targets)
    expect(enemies.filter((enemy) => enemy.hp < enemy.maxHp)).toHaveLength(GEAR_EFFECT_TUNING.giangThe.targets)
  })

  test('tháo món thứ năm thì không còn giáng sét', () => {
    const world = equipped(pieces(thienLoi, 4))
    surround(world, 10)
    const events = record(world, GEAR_EFFECT_TUNING.giangThe.every + 0.2)
    expect(events.filter((event) => event.type === 'skyBolt')).toHaveLength(0)
  })
})

describe('Huyền Vũ', () => {
  test('3 món phản đòn về kẻ đánh, đòn không có chủ thì thôi', () => {
    const world = equipped(pieces(huyenVu, 3))
    const enemy = dummy(world, 30, 0)
    damageHero(world, 30, enemy)
    const hurt = world.hero.maxHp - world.hero.hp
    expect(damageDone([enemy])).toBeCloseTo(hurt * GEAR_EFFECT_TUNING.phanChan.share)
    damageHero(world, 30, null)
    expect(damageDone([enemy])).toBeCloseTo(hurt * GEAR_EFFECT_TUNING.phanChan.share)
  })

  test('4 món định kỳ tạo khiên, cộng dồn với Khiên Cát', () => {
    for (const neigong of [null, 'khienCat'] as const) {
      const world = equipped(pieces(huyenVu, 4), { neigong })
      const before = world.hero.shield
      record(world, GEAR_EFFECT_TUNING.khienDa.every + 0.2)
      expect(world.hero.shield).toBeCloseTo(before + world.hero.maxHp * GEAR_EFFECT_TUNING.khienDa.share)
    }
  })

  test('5 món: bị đánh thì chấn quanh mình và làm chậm, có hồi chiêu', () => {
    const world = equipped(pieces(huyenVu, 5))
    const near = dummy(world, 60, 0)
    const far = dummy(world, 200, 0)
    damageHero(world, 10, null)
    stepWorld(world, IDLE)
    expect(damageDone([near])).toBeGreaterThan(0)
    expect(near.slowTime).toBeGreaterThan(0)
    expect(far.hp).toBe(far.maxHp)
    const after = near.hp
    damageHero(world, 10, null)
    stepWorld(world, IDLE)
    expect(near.hp).toBe(after)
    record(world, GEAR_EFFECT_TUNING.tranThe.cooldown)
    damageHero(world, 10, null)
    stepWorld(world, IDLE)
    expect(near.hp).toBeLessThan(after)
  })
})
