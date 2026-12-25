import { describe, expect, test } from 'vitest'
import type { RelicId } from '../../src/data/types'
import { damageEnemy } from '../../src/sim/combat'
import { spawnEnemy, type Enemy } from '../../src/sim/enemies'
import { createBattle, finishWave, startRun, type Run } from '../../src/sim/run'
import { stepBattle } from '../../src/sim/runEvents'
import { stepWorld, STEP, type Input, type SimEvent, type World } from '../../src/sim/world'
import { IDLE, run as advance } from './setup'

function battle(relic: RelicId | null, wave = 1): { run: Run; world: World } {
  const run: Run = { ...startRun('truongCo', 'chinhTong', 7, relic), wave }
  const world = createBattle(run)
  world.spawnBudget = Number.NEGATIVE_INFINITY
  world.cooldowns.fill(Number.POSITIVE_INFINITY)
  return { run, world }
}

function dummy(world: World, dx: number): Enemy {
  const enemy = spawnEnemy(world, 'thoPhi', world.hero.x + dx, world.hero.y)!
  Object.assign(enemy, { hp: 1_000_000, maxHp: 1_000_000, speed: 0, contactCooldown: Number.POSITIVE_INFINITY })
  return enemy
}

const killBosses = (world: World) => {
  for (const enemy of [...world.enemies]) damageEnemy(world, enemy, enemy.hp, false)
}

describe('Hổ Phù Hắc Lâm', () => {
  test('gọi hai lâu la ở giây 1 và giây 13, mỗi đợt ở lại 10 giây', () => {
    const { world } = battle('hoPhuHacLam')
    const changes: [number, number][] = []
    let previous = 0
    for (let step = 1; step <= 24 / STEP; step++) {
      stepWorld(world, IDLE)
      if (world.allies.length !== previous) changes.push([Math.round(step * STEP * 100) / 100, world.allies.length])
      previous = world.allies.length
    }

    expect(changes).toEqual([
      [1, 2],
      [11, 0],
      [13, 2],
      [23, 0],
    ])
  })

  test('lâu la đánh quái gần con trỏ nhất, sát thương 12 nhân phần trăm sát thương', () => {
    const { world } = battle('hoPhuHacLam')
    world.build.stats.damage = 150
    const byHero = dummy(world, -60)
    const byCursor = dummy(world, 130)
    const input: Input = { ...IDLE, aim: { x: byCursor.x + 20, y: byCursor.y } }
    const hits: SimEvent[] = []
    for (let step = 0; step < 4 / STEP; step++) {
      stepWorld(world, input)
      hits.push(...world.events.filter((event) => event.type === 'enemyHit'))
    }

    expect(byHero.hp).toBe(byHero.maxHp)
    expect(hits.length).toBeGreaterThanOrEqual(6)
    expect(new Set(hits.map((hit) => hit.type === 'enemyHit' && hit.amount))).toEqual(new Set([18]))
    expect(byCursor.maxHp - byCursor.hp).toBe(hits.length * 18)
  })

  test('không có bảo vật thì không có lâu la', () => {
    const { world } = battle(null)
    advance(world, 14)

    expect(world.allies).toEqual([])
  })
})

describe('bảo vật của boss', () => {
  test('hạ Trại Chủ lần đầu: nhận Hổ Phù và sự kiện relicFound', () => {
    const { run, world } = battle(null, 5)
    killBosses(world)

    const events = stepBattle(run, world, IDLE)
    const after = finishWave(run, world)

    expect(events.map((event) => event.type)).toEqual(['kills', 'waveCleared', 'bossKilled', 'relicFound'])
    expect(events).toContainEqual({ type: 'relicFound', relicId: 'hoPhuHacLam' })
    expect(after).toMatchObject({ relics: ['hoPhuHacLam'], carriedRelic: null, gold: 30 })
    expect(createBattle(after).relics).toEqual(['hoPhuHacLam'])
  })

  test('đã mang Hổ Phù: nhận 100 vàng, không nhận trùng', () => {
    const { run, world } = battle('hoPhuHacLam', 5)
    killBosses(world)

    const events = stepBattle(run, world, IDLE)

    expect(events.map((event) => event.type)).toEqual(['kills', 'waveCleared', 'bossKilled'])
    expect(finishWave(run, world)).toMatchObject({ relics: ['hoPhuHacLam'], carriedRelic: 'hoPhuHacLam', gold: 130 })
  })

  test('boss hai thân: chỉ nhận một lần, khi cả hai đã gục', () => {
    const { run, world } = battle(null, 15)
    damageEnemy(world, world.enemies[0], world.enemies[0].hp, false)
    expect(stepBattle(run, world, IDLE)).toEqual([])
    killBosses(world)

    expect(stepBattle(run, world, IDLE).filter((event) => event.type === 'relicFound')).toEqual([
      { type: 'relicFound', relicId: 'songDaoKhuyet' },
    ])
  })
})
