import { describe, expect, test } from 'vitest'
import { SLOT_IDS, type SlotId } from '../../src/data/trees/types'
import type { VariantId } from '../../src/data/variants'
import { ARENA, isInside } from '../../src/sim/arena'
import { learn, undoLearn } from '../../src/sim/arts'
import { damageEnemy, knockback } from '../../src/sim/combat'
import { createBattle, startRun, startTraining, type Run } from '../../src/sim/run'
import { restEvents, stepBattle } from '../../src/sim/runEvents'
import { stepTraining, syncLoadout } from '../../src/sim/training'
import { clearTrainingGear, equipTraining, equipTrainingSet } from '../../src/sim/trainingGear'
import { GEAR_SETS } from '../../src/data/gearSets'
import { STEP, type World } from '../../src/sim/world'
import { IDLE, run as advance } from './setup'

function yard(): { run: Run; world: World } {
  const run = startTraining('truongCo', 7)
  return { run, world: createBattle(run) }
}

const PICKS: Partial<Record<SlotId, VariantId>> = { root: 'lienHoan', skillA: 'dayRa', skillB: 'noPhu', ultimate: 'muaSet' }

const study = (run: Run, slot: SlotId) => learn(run, slot) ?? learn(run, slot, PICKS[slot])

function learnEverything(run: Run): Run {
  for (let current = run; ; ) {
    const next = SLOT_IDS.map((slot) => study(current, slot)).find((learned) => learned !== null)
    if (!next) return current
    current = next
  }
}

const still = (world: World) => world.enemies.filter((enemy) => enemy.speed === 0)
const running = (world: World) => world.enemies.filter((enemy) => enemy.speed > 0)
const kill = (world: World, index = 0) => damageEnemy(world, world.enemies[index], world.enemies[index].hp, false)

describe('sân tập', () => {
  test('học được trọn cây', () => {
    const learned = learnEverything(startTraining('truongCo', 7))

    expect(learned.learned).toEqual({ root: 10, sharedBuff: 5, skillA: 10, skillB: 10, buffA: 5, buffB: 5, perkA: 5, perkB: 5, ultimate: 10 })
    expect(learned.exp).toBe(0)
  })

  test('luôn có 5 quái đứng yên và 5 quái chạy; con bị hạ trở lại sau 1.5 giây', () => {
    const { world } = yard()
    world.cooldowns.fill(Number.POSITIVE_INFINITY)

    expect([still(world).length, running(world).length]).toEqual([5, 5])
    for (const enemy of world.enemies) expect([enemy.hp, enemy.coins, enemy.exp]).toEqual([200, 0, 0])
    for (const enemy of still(world)) {
      expect(enemy.damage).toBe(0)
      expect(Math.abs(world.hero.y - enemy.y)).toBe(120)
    }
    for (const enemy of running(world)) expect(enemy.damage).toBe(4)

    kill(world)
    advance(world, 1.4)
    expect(world.enemies).toHaveLength(9)
    advance(world, 0.2)
    expect([still(world).length, running(world).length]).toEqual([5, 5])
    expect([world.coins.length, world.collected, world.expGained]).toEqual([0, 0, 0])
  })

  test('hình nộm đứng yên bị đẩy lùi thì về lại chỗ, hình nộm đuổi theo thì không bị kéo về', () => {
    const { world } = yard()
    world.cooldowns.fill(Number.POSITIVE_INFINITY)
    const [dummy] = still(world)
    const [runner] = running(world)
    const spot = { x: dummy.x, y: dummy.y }
    runner.speed = 0.001
    const pushed = { x: runner.x, y: runner.y }

    knockback(world, dummy)
    knockback(world, runner)
    advance(world, STEP)

    expect({ x: dummy.x, y: dummy.y }).toEqual(spot)
    expect(Math.hypot(runner.x - pushed.x, runner.y - pushed.y)).toBeGreaterThan(30)
  })

  test.each([
    [10, 10],
    [ARENA.w - 10, 10],
    [10, ARENA.h - 10],
    [ARENA.w - 10, ARENA.h - 10],
  ])('nhân vật ở góc (%i, %i): quái chạy vẫn mọc trong sân, cách đúng 240', (x, y) => {
    const spawned = (seed: number) => {
      const world = createBattle(startTraining('truongCo', seed))
      Object.assign(world.hero, { x, y })
      return Array.from({ length: 20 }, () => {
        for (const post of world.training!) Object.assign(post, { enemyId: 0, wait: 0 })
        world.enemies = []
        stepTraining(world)
        return running(world).map((enemy) => ({ x: enemy.x, y: enemy.y }))
      }).flat()
    }

    const spots = spawned(7)

    expect(spots).toHaveLength(100)
    for (const spot of spots) {
      expect(Math.hypot(spot.x - x, spot.y - y)).toBeCloseTo(240)
      expect(isInside({ x: 0, y: 0, w: ARENA.w, h: ARENA.h }, spot)).toBe(true)
    }
    expect(spawned(7)).toEqual(spots)
  })

  test('đứng trong hàng quái đứng yên không mất máu', () => {
    const { world } = yard()
    world.cooldowns.fill(Number.POSITIVE_INFINITY)
    for (const enemy of running(world)) enemy.speed = enemy.damage = 0
    Object.assign(world.hero, { x: world.enemies[0].x, y: world.enemies[0].y })

    advance(world, 1)

    expect(world.hero.hp).toBe(world.hero.maxHp)
  })

  test('không sinh quái thường, không hết giờ, nhân vật về đầy máu khi hết máu', () => {
    const { world } = yard()
    world.cooldowns.fill(Number.POSITIVE_INFINITY)
    world.time = 1000
    world.hero.hp = 1
    Object.assign(running(world)[0], { x: world.hero.x, y: world.hero.y })
    advance(world, STEP)
    expect(world.hero.hp).toBe(world.hero.maxHp)

    advance(world, 5)

    expect(world.status).toBe('fighting')
    expect(world.hero.hp).toBeGreaterThan(world.hero.maxHp / 2)
    expect(world.enemies).toHaveLength(10)
    expect(world.births).toHaveLength(0)
  })

  test('stepBattle không phát sự kiện nào, kể cả khi có chiêu cấp 10', () => {
    const { run, world } = yard()
    const mastered = learnEverything(run)
    syncLoadout(world, mastered)

    const events = Array.from({ length: 600 }, () => stepBattle(mastered, world, IDLE)).flat()

    expect(world.kills).toBeGreaterThan(0)
    expect(events).toEqual([])
    expect(restEvents(mastered)).toEqual([])
  })

  test('syncLoadout giữa trận: chiêu mới ra được, hồi chiêu cũ giữ nguyên, thú và vòng xoay lên cấp theo', () => {
    const { run, world } = yard()
    advance(world, 0.1)
    const [root] = world.skills
    const [rootCooldown] = world.cooldowns
    expect(rootCooldown).toBeGreaterThan(0)
    world.orbits.push({ skill: root, cast: { pushed: new Set(), burst: new Set(), bounds: null }, count: 1, radius: 1, angle: 0, remaining: 9, hitIds: new Set(), burstReady: false })
    world.summons.push({ skill: root, cast: world.orbits[0].cast, x: 0, y: 0, remaining: 9, attackIn: 9 })

    let studied = run
    for (const slot of ['root', 'sharedBuff', 'root', 'root', 'skillB', 'skillB', 'skillB', 'skillB', 'buffB', 'buffB', 'perkB', 'skillA'] as const) {
      studied = study(studied, slot)!
    }
    syncLoadout(world, studied)

    expect(world.skills.map(({ skillId, level }) => [skillId, level])).toEqual([['lienLoi', 4], ['loiTrong', 1], ['tranPhu', 4]])
    expect(world.cooldowns).toEqual([rootCooldown, 0, 0])
    expect(world.orbits[0].skill.level).toBe(4)
    expect(world.summons[0].skill.level).toBe(4)
    expect(world.build.perks).toEqual({ danLoi: 1 })
    expect(world.buffs.map((slot) => slot && [slot.id, slot.level])).toEqual([['tuLoi', 1], ['hoThanPhu', 2]])

    advance(world, 0.1, { ...IDLE, buffs: [true, false] })
    expect(world.cooldowns[1]).toBeGreaterThan(0)
    const active = world.buffs[0]!
    syncLoadout(world, learn(studied, 'sharedBuff')!)
    expect(world.buffs[0]).toEqual({ ...active, level: 2 })
  })

  test('mặc thử đồ bộ: đổi chỉ số, máu và hiệu ứng ngay trong trận, không tốn vàng hay ghi tiến trình', () => {
    const { run, world } = yard()
    const full = equipTrainingSet(run, 'huyenVu')!
    world.gear.stormClock = 5
    syncLoadout(world, full)

    expect(Object.keys(full.worn)).toHaveLength(5)
    expect(full.gold).toBe(run.gold)
    expect(full.shop).toBeNull()
    expect(world.build.gear.effects).toContain('tranThe')
    expect(world.hero.maxHp).toBe(world.build.stats.hp)
    expect(world.hero.hp).toBe(world.hero.maxHp)
    expect(world.gear.stormClock).toBe(0)
    expect(restEvents(full)).toEqual([])

    const mixed = equipTraining(full, 'robe', GEAR_SETS[0].pieceIds[1])!
    expect(mixed.worn.robe).toBe('aoBongDay')
    const bare = clearTrainingGear(mixed)!
    syncLoadout(world, bare)
    expect(bare.worn).toEqual({})
    expect(world.hero.maxHp).toBe(createBattle(run).hero.maxHp)
    expect(equipTraining(mixed, 'robe', null)!.worn.robe).toBeUndefined()
  })

  test('chỉ sân tập mới được mặc thử, và món phải đúng vị trí', () => {
    const real = startRun('truongCo', 'chinhTong', 7)
    expect(equipTrainingSet(real, 'thienLoi')).toBeNull()
    expect(equipTraining(real, 'robe', 'aoBongDay')).toBeNull()
    expect(clearTrainingGear(real)).toBeNull()
    expect(equipTraining(startTraining('truongCo', 7), 'hat', 'aoBongDay')).toBeNull()
  })

  test('hoàn lại ở sân tập bỏ chiêu khỏi trận cùng thú và vòng xoay của nó', () => {
    const { run, world } = yard()
    const studied = (['root', 'root', 'root', 'skillA'] as const).reduce((current, slot) => study(current, slot)!, run)
    syncLoadout(world, studied)
    world.summons.push({ skill: world.skills[1], cast: { pushed: new Set(), burst: new Set(), bounds: null }, x: 0, y: 0, remaining: 9, attackIn: 9 })

    syncLoadout(world, undoLearn(studied)!)

    expect(world.skills.map((skill) => skill.skillId)).toEqual(['lienLoi'])
    expect(world.cooldowns).toHaveLength(1)
    expect(world.summons).toEqual([])
  })
})
