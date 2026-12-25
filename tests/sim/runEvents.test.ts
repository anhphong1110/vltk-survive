import { describe, expect, test } from 'vitest'
import type { SkillRank } from '../../src/rules/form'
import { damageEnemy } from '../../src/sim/combat'
import { spawnEnemy } from '../../src/sim/enemies'
import { buy, createBattle, merge, startRun, type Run } from '../../src/sim/run'
import { mergeEvents, purchaseEvents, stepBattle } from '../../src/sim/runEvents'
import { STEP, type World } from '../../src/sim/world'
import { inShop, offer } from './runs'
import { IDLE } from './setup'

const skill = (skillId: string, level: SkillRank = 1) => ({ skillId, level })

function battle(wave: number): { run: Run; world: World } {
  const run: Run = { ...startRun('truongCo', 'dungHop', 7), wave }
  const world = createBattle(run)
  world.spawnBudget = Number.NEGATIVE_INFINITY
  world.cooldowns.fill(Number.POSITIVE_INFINITY)
  return { run, world }
}

function killOne(world: World): void {
  const enemy = spawnEnemy(world, 'thoPhi', 10, 10)!
  damageEnemy(world, enemy, enemy.hp, false)
}

const killBoss = (world: World, index = 0) => damageEnemy(world, world.enemies[index], world.enemies[index].hp, false)

function timeOut(world: World): void {
  world.time = 1000
}

describe('sự kiện hết màn', () => {
  test('đang đánh thì chưa ghi gì', () => {
    const { run, world } = battle(1)
    killOne(world)

    expect(stepBattle(run, world, IDLE)).toEqual([])
  })

  test('mỗi quái chết được đếm một lần', () => {
    const { world } = battle(1)
    const enemy = spawnEnemy(world, 'thoPhi', 10, 10)!
    damageEnemy(world, enemy, enemy.hp, false)
    damageEnemy(world, enemy, enemy.hp, false)
    killOne(world)

    expect(world.kills).toBe(2)
  })

  test('qua màn ghi số quái và màn đã qua, đúng một lần', () => {
    const { run, world } = battle(3)
    killOne(world)
    timeOut(world)

    expect(stepBattle(run, world, IDLE)).toEqual([
      { type: 'kills', count: 1 },
      { type: 'waveCleared', wave: 3, mode: 'dungHop' },
    ])
    expect(stepBattle(run, world, IDLE)).toEqual([])
    expect(world.events).toEqual([])
  })

  test('thua thì chỉ ghi số quái', () => {
    const { run, world } = battle(3)
    killOne(world)
    world.hero.hp = 1
    world.hero.shield = 0
    const attacker = spawnEnemy(world, 'thoPhi', world.hero.x, world.hero.y)!
    attacker.damage = 100000

    expect(stepBattle(run, world, IDLE)).toEqual([{ type: 'kills', count: 1 }])
    expect(stepBattle(run, world, IDLE)).toEqual([])
  })

  test('boss: ghi tỉ lệ máu trước khi hồi cuối màn', () => {
    const { run, world } = battle(5)
    world.hero.hp = world.hero.maxHp * 0.25
    killBoss(world)

    expect(stepBattle(run, world, IDLE)).toContainEqual({ type: 'bossKilled', hpRatio: 0.25 })
    expect(world.hero.hp).toBe(world.hero.maxHp)
  })

  test('Song Đao Huynh Đệ: chỉ ghi khi con thứ hai chết, theo máu lúc đó', () => {
    const { run, world } = battle(15)
    world.hero.hp = world.hero.maxHp * 0.9
    killBoss(world)
    expect(stepBattle(run, world, IDLE)).toEqual([])

    world.hero.hp = world.hero.maxHp * 0.2
    killBoss(world)
    const bossKills = stepBattle(run, world, IDLE).filter((event) => event.type === 'bossKilled')

    expect(bossKills).toEqual([{ type: 'bossKilled', hpRatio: 0.2 }])
  })

  test('qua màn 20 thì thêm thắng ván', () => {
    const { run, world } = battle(20)
    killBoss(world)
    world.time = STEP

    expect(stepBattle(run, world, IDLE).map((event) => event.type)).toEqual(['kills', 'waveCleared', 'bossKilled', 'won'])
  })
})

describe('sự kiện ghép chiêu', () => {
  test('nút ghép ghi cấp mới', () => {
    const run = inShop({ skills: [skill('tranPhu'), skill('lienLoi', 2), skill('lienLoi', 2)] })

    expect(mergeEvents(merge(run, 2, 1)!, 2, 1)).toEqual([{ type: 'merged', level: 3 }])
  })

  test('mua khi đủ 6 ô thì ghép ngay và ghi cấp mới', () => {
    const skills = [...Array.from({ length: 5 }, () => skill('tranPhu')), skill('lienLoi', 2)]
    const run = inShop({ coins: 100, skills }, [offer({ level: 2 })])

    expect(purchaseEvents(run, buy(run, 0)!)).toEqual([{ type: 'merged', level: 3 }])
  })

  test('mua chiêu cấp 3 vào ô trống hay mua trang bị không phải là ghép', () => {
    const run = inShop({ coins: 100 }, [offer({ level: 3 }), offer({ kind: 'item', id: 'giayCo' })])

    expect(purchaseEvents(run, buy(run, 0)!)).toEqual([])
    expect(purchaseEvents(run, buy(run, 1)!)).toEqual([])
  })
})
