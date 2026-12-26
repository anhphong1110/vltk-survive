import { describe, expect, test } from 'vitest'
import { rerollPrice, type Offer } from '../../src/rules/shop'
import { learn } from '../../src/sim/arts'
import { damageEnemy, damageHero } from '../../src/sim/combat'
import { spawnEnemy } from '../../src/sim/enemies'
import { FINAL_WAVE, buy, chooseManual, createBattle, finishWave, nextWave, reroll, startRun, toggleLock, type Run } from '../../src/sim/run'
import { stepBattle } from '../../src/sim/runEvents'
import { spawnEnemies } from '../../src/sim/spawner'
import { clearedWorld, inShop, offer } from './runs'
import { IDLE } from './setup'

const newRun = () => startRun('truongCo', 'chinhTong', 7)

function beat(run: Run) {
  const world = createBattle(run)
  if (world.enemies.length === 0) world.time = 1000
  for (const boss of [...world.enemies]) damageEnemy(world, boss, boss.hp, false)
  return { world, events: stepBattle(run, world, IDLE) }
}

describe('ván mới', () => {
  test('ván mới có Thiên Tế Tấn Lôi cấp 1, 0 kinh nghiệm, 0 vàng', () => {
    const run = newRun()
    expect(run).toEqual({
      mode: 'chinhTong',
      characterId: 'truongCo',
      seed: 7,
      wave: 1,
      gold: 0,
      exp: 0,
      learned: {},
      variants: {},
      bindings: [null, null],
      worn: {},
      relics: [],
      manuals: [],
      manualOffer: [],
      shop: null,
      phase: 'battle',
      undo: [],
      training: false,
    })
    expect(createBattle(run).skills).toEqual([{ skillId: 'lienLoi', level: 1 }])
  })

  test('nhận ở ải 5 nhưng không mang theo khi chơi lại', () => {
    const run = { ...newRun(), wave: 5 }
    const end = finishWave(run, clearedWorld(run, 30))
    expect(end.relics).toEqual(['hoPhuHacLam'])
    expect(startRun('truongCo', 'chinhTong', 8)).not.toHaveProperty('carriedRelic')
    expect(startRun('truongCo', 'chinhTong', 8)).toMatchObject({ wave: 1, gold: 0, exp: 0, worn: {}, learned: {}, relics: [] })
  })
})

describe('các luật mới trong cùng một ván', () => {
  const equipped = () => {
    let run = inShop({ exp: 10_000, gold: 500, relics: ['hoPhuHacLam'], manualOffer: ['nguLoi'] }, [
      offer({ gearId: 'chuongGioDong' }),
      offer({ gearId: 'aoBongDay' }),
    ])
    for (const [slot, variant] of [['root', 'lienHoan'], ['skillA', 'hutVao']] as const) {
      while ((run.learned[slot] ?? 1) < 4) run = learn(run, slot) ?? learn(run, slot, variant)!
    }
    return buy(buy(chooseManual(run, 'nguLoi')!, 0)!, 1)!
  }

  test('nextWave giữ đồ, bí kíp, biến thể, bảo vật và trận sau vẫn dùng chúng', () => {
    const before = equipped()
    const after = nextWave(before)
    expect(after).toMatchObject({
      wave: 2,
      variants: { root: 'lienHoan', skillA: 'hutVao' },
      manuals: ['nguLoi'],
      relics: ['hoPhuHacLam'],
      worn: { weapon: 'chuongGioDong', robe: 'aoBongDay' },
    })
    const world = createBattle(after)
    expect(world.skills.map((skill) => skill.variant)).toEqual(['lienHoan', 'hutVao'])
    expect(world.relics).toEqual(['hoPhuHacLam'])
    expect(world.build.manuals).toEqual(['nguLoi'])
    expect(world.build.gear.counts).toEqual({ thienLoi: 2 })
  })

  test('ván bắt đầu lại sau đó không mang theo gì', () => {
    nextWave(equipped())
    const fresh = startRun('truongCo', 'chinhTong', 9)
    expect(fresh).toMatchObject({ variants: {}, manuals: [], manualOffer: [], relics: [], worn: {}, learned: {}, gold: 0, exp: 0 })
    expect(createBattle(fresh).build.gear.counts).toEqual({})
  })
})

describe('kinh nghiệm và vàng', () => {
  test('quái chết cộng kinh nghiệm ngay, vàng phải nhặt', () => {
    const world = createBattle(newRun())
    const enemy = spawnEnemy(world, 'suTuDa', world.hero.x + 300, world.hero.y)!
    damageEnemy(world, enemy, enemy.hp, false)
    expect(world.expGained).toBe(4)
    expect(world.collected).toBe(0)
    expect(world.coins.length).toBeGreaterThan(0)
  })

  test('quái không trả vàng thì không trả kinh nghiệm', () => {
    const world = createBattle({ ...newRun(), wave: 5 })
    world.time = 61
    world.spawnBudget = 100
    spawnEnemies(world)
    const late = world.enemies.filter((enemy) => enemy.kind !== world.enemies[0].kind)
    expect(late.length).toBeGreaterThan(0)
    for (const enemy of late) expect([enemy.coins, enemy.exp]).toEqual([0, 0])
  })

  test('qua màn thì nhận vàng, kinh nghiệm và mở tiệm 4 món', () => {
    const run = newRun()
    const world = clearedWorld(run, 12)
    world.expGained = 30
    const after = finishWave(run, world)
    expect(after).toMatchObject({ phase: 'rest', gold: 12, exp: 30, wave: 1 })
    expect(after.shop?.offers).toHaveLength(4)
    expect(after.shop?.rerolls).toBe(0)
  })

  test('kinh nghiệm dư còn nguyên sau nextWave', () => {
    const run = learn(inShop({ exp: 100 }), 'root')!
    expect(nextWave(run)).toMatchObject({ exp: 25, wave: 2, phase: 'battle', undo: [] })
  })
})

describe('hết màn', () => {
  test('trận chưa xong thì ván không đổi, và không cộng vàng hai lần', () => {
    const run = newRun()
    expect(finishWave(run, createBattle(run))).toBe(run)
    const world = clearedWorld(run, 5)
    const after = finishWave(run, world)
    expect(finishWave(after, world)).toBe(after)
  })

  test('đi trọn 20 màn: nghỉ sau 1-19, thắng đúng một lần sau 20, không mở tiệm nữa', () => {
    let run = newRun()
    let wins = 0
    const offered: number[] = []
    for (let wave = 1; wave <= FINAL_WAVE; wave++) {
      expect(run).toMatchObject({ phase: 'battle', wave })
      const { world, events } = beat(run)
      wins += events.filter((event) => event.type === 'won').length
      expect(stepBattle(run, world, IDLE)).toEqual([])
      const end = finishWave(run, world)
      if (end.manualOffer.length > 0) offered.push(wave)
      if (wave === FINAL_WAVE) {
        expect(end).toMatchObject({ phase: 'won', shop: null, manualOffer: [], undo: [] })
        expect(end.relics).toEqual(['hoPhuHacLam', 'denHongCham', 'songDaoKhuyet', 'matNaVoDien'])
        expect(nextWave(end)).toBe(end)
        expect(reroll(end)).toBeNull()
        expect(buy(end, 0)).toBeNull()
      } else {
        expect(end.phase).toBe('rest')
        expect(end.shop?.offers).toHaveLength(4)
        run = nextWave(end.manualOffer.length > 0 ? chooseManual(end, end.manualOffer[0])! : end)
      }
    }
    expect(wins).toBe(1)
    expect(offered).toEqual([2, 4, 8, 12, 16])
  })

  test('nhân vật chết là thua', () => {
    const run = newRun()
    const world = createBattle(run)
    damageHero(world, 100000, null)
    expect(finishWave(run, world).phase).toBe('lost')
  })

  test('màn mới bắt đầu đầy máu, có cả máu từ trang bị', () => {
    const world = createBattle(nextWave(inShop({ worn: { robe: 'aoBongDay' } })))
    expect(world.wave).toBe(2)
    expect(world.hero.hp).toBe(world.hero.maxHp)
    expect(world.hero.maxHp).toBe(createBattle(inShop()).hero.maxHp + 20)
  })

  test('mỗi màn dùng một seed khác, cùng seed thì giống nhau', () => {
    const draws = (run: Run) => createBattle(run).rng.next()
    const run = newRun()
    expect(draws(run)).toBe(draws({ ...run }))
    expect(draws(run)).not.toBe(draws({ ...run, wave: 2 }))
    expect(draws(run)).not.toBe(draws({ ...run, seed: 8 }))
  })
})

describe('mua', () => {
  test('trừ vàng, mặc ngay và đánh dấu đã bán, không mua lại được', () => {
    const run = inShop({ gold: 70 }, [offer({ gearId: 'giayCo', locked: true })])
    const after = buy(run, 0)!
    expect(after.gold).toBe(10)
    expect(after.worn).toEqual({ boots: 'giayCo' })
    expect(after.shop!.offers[0]).toMatchObject({ sold: true, locked: false })
    expect(buy(after, 0)).toBeNull()
  })

  test('thiếu vàng, sai ô hoặc không ở tiệm thì trả null', () => {
    const run = inShop({ gold: 59 })
    expect(buy(run, 0)).toBeNull()
    expect(buy(run, 4)).toBeNull()
    expect(buy({ ...run, gold: 100, phase: 'battle' }, 0)).toBeNull()
  })
})

describe('khóa và đổi hàng', () => {
  test('khóa rồi mở khóa, không khóa được món đã bán', () => {
    const run = inShop({}, [offer(), offer({ sold: true })])
    const locked = toggleLock(run, 0)!
    expect(locked.shop!.offers[0].locked).toBe(true)
    expect(toggleLock(locked, 0)!.shop!.offers[0].locked).toBe(false)
    expect(toggleLock(run, 1)).toBeNull()
    expect(toggleLock(run, 4)).toBeNull()
  })

  test('đổi hàng trừ vàng theo giá tăng dần và giữ món khóa', () => {
    const kept: Offer = offer({ gearId: 'canLongVan', locked: true })
    const run = inShop({ gold: 100 }, [kept, offer(), offer(), offer()])
    const once = reroll(run)!
    const twice = reroll(once)!
    expect(once.gold).toBe(100 - rerollPrice(1, 0))
    expect(twice.gold).toBe(once.gold - rerollPrice(1, 1))
    expect(twice.shop!.rerolls).toBe(2)
    expect(twice.shop!.offers[0]).toEqual(kept)
  })

  test('khóa cả bốn món thì không đổi được, còn một món đã bán thì được', () => {
    const locked = offer({ locked: true })
    expect(reroll(inShop({ gold: 100 }, [locked, locked, locked, locked]))).toBeNull()
    expect(reroll(inShop({ gold: 100 }, [locked, locked, locked, offer({ sold: true })]))).not.toBeNull()
  })

  test('thiếu vàng hoặc đang đánh thì không đổi được', () => {
    expect(reroll(inShop({ gold: 1 }))).toBeNull()
    expect(reroll({ ...inShop({ gold: 100 }), phase: 'battle' })).toBeNull()
  })
})

describe('tất định và bất biến', () => {
  const firstRest = (seed: number) => {
    const start = startRun('truongCo', 'chinhTong', seed)
    return finishWave(start, clearedWorld(start, 100))
  }

  function play(seed: number): Run {
    let run = reroll(firstRest(seed))!
    run = buy(run, 0) ?? run
    run = nextWave(run)
    return finishWave(run, clearedWorld(run, 100))
  }

  test('cùng seed và cùng thao tác cho cùng kết quả', () => {
    expect(play(3)).toEqual(play(3))
    expect(play(3).shop).not.toEqual(play(4).shop)
  })

  test('mỗi lượt rút hàng khác nhau', () => {
    const first = firstRest(3)
    const rerolled = reroll(first)!
    const second = finishWave(nextWave(first), clearedWorld(nextWave(first)))
    expect(rerolled.shop!.offers).not.toEqual(first.shop!.offers)
    expect(second.shop!.offers).not.toEqual(first.shop!.offers)
  })

  test('không thao tác nào sửa ván cũ', () => {
    const run = deepFreeze(learn(inShop({ gold: 100, exp: 1000 }), 'root')!)
    expect(() => {
      buy(run, 0)
      toggleLock(run, 0)
      reroll(run)
      learn(run, 'sharedBuff')
      nextWave(run)
    }).not.toThrow()
  })
})

function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    Object.values(value).forEach(deepFreeze)
    Object.freeze(value)
  }
  return value
}
