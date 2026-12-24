import { describe, expect, test } from 'vitest'
import { rerollPrice, sellPrice, type Offer } from '../../src/rules/shop'
import { damageHero } from '../../src/sim/combat'
import { buy, createBattle, finishWave, merge, nextWave, reroll, sell, startRun, toggleLock, type Run } from '../../src/sim/run'
import { clearedWorld, inShop, offer } from './runs'

const skill = (skillId: string, level: 1 | 2 | 3 | 4 = 1) => ({ skillId, level })

describe('ván mới', () => {
  test('có chiêu khởi đầu, 0 bạc, đang ở màn 1', () => {
    expect(startRun('truongCo', 'dungHop', 7)).toEqual({
      mode: 'dungHop',
      characterId: 'truongCo',
      seed: 7,
      wave: 1,
      coins: 0,
      skills: [skill('lienLoi')],
      items: [],
      shop: null,
      phase: 'battle',
    })
  })
})

describe('hết màn', () => {
  test('qua màn thì nhận bạc và mở tiệm 4 món', () => {
    const run = startRun('truongCo', 'dungHop', 7)
    const world = clearedWorld(run, 12)
    const after = finishWave(run, world)
    expect(after.phase).toBe('shop')
    expect(after.coins).toBe(12)
    expect(after.wave).toBe(1)
    expect(after.shop?.offers).toHaveLength(4)
    expect(after.shop?.rerolls).toBe(0)
  })

  test('trận chưa xong thì ván không đổi, và không cộng bạc hai lần', () => {
    const run = startRun('truongCo', 'dungHop', 7)
    expect(finishWave(run, createBattle(run))).toBe(run)
    const world = clearedWorld(run, 5)
    const after = finishWave(run, world)
    expect(finishWave(after, world)).toBe(after)
  })

  test('xong màn 20 là thắng', () => {
    const run: Run = { ...startRun('truongCo', 'dungHop', 7), wave: 20 }
    expect(finishWave(run, clearedWorld(run)).phase).toBe('won')
  })

  test('nhân vật chết là thua', () => {
    const run = startRun('truongCo', 'dungHop', 7)
    const world = createBattle(run)
    damageHero(world, 100000, null)
    expect(finishWave(run, world).phase).toBe('lost')
  })

  test('màn mới bắt đầu đầy máu, có cả máu từ trang bị', () => {
    const run = inShop({ items: ['boKhiHoan'] })
    const world = createBattle(nextWave(run))
    expect(world.wave).toBe(2)
    expect(world.hero.hp).toBe(world.hero.maxHp)
    expect(world.hero.maxHp).toBe(createBattle(inShop()).hero.maxHp + 20)
  })

  test('mỗi màn dùng một seed khác, cùng seed thì giống nhau', () => {
    const draws = (run: Run) => createBattle(run).rng.next()
    const run = startRun('truongCo', 'dungHop', 7)
    expect(draws(run)).toBe(draws({ ...run }))
    expect(draws(run)).not.toBe(draws({ ...run, wave: 2 }))
    expect(draws(run)).not.toBe(draws({ ...run, seed: 8 }))
  })
})

describe('mua', () => {
  test('trừ bạc, thêm chiêu và đánh dấu đã bán, không mua lại được', () => {
    const run = inShop({ coins: 50 }, [offer({ id: 'tranPhu', price: 22, locked: true })])
    const after = buy(run, 0)!
    expect(after.coins).toBe(28)
    expect(after.skills).toEqual([skill('lienLoi'), skill('tranPhu')])
    expect(after.shop!.offers[0]).toMatchObject({ sold: true, locked: false })
    expect(buy(after, 0)).toBeNull()
  })

  test('trang bị vào danh sách trang bị', () => {
    const run = inShop({ coins: 50 }, [offer({ kind: 'item', id: 'giayCo', price: 18 })])
    expect(buy(run, 0)!.items).toEqual(['giayCo'])
    expect(buy(run, 0)!.skills).toEqual(run.skills)
  })

  test('thiếu bạc, sai ô hoặc không ở tiệm thì trả null', () => {
    const run = inShop({ coins: 17 }, [offer({ price: 18 })])
    expect(buy(run, 0)).toBeNull()
    expect(buy(run, 4)).toBeNull()
    expect(buy({ ...run, coins: 100, phase: 'battle' }, 0)).toBeNull()
  })

  test('đủ 6 ô vẫn mua được chiêu ghép được, không thì trả null', () => {
    const skills = ['lienLoi', 'tranPhu', 'loiTrong', 'thienKiep', 'luuSa', 'saBao'].map((id) => skill(id))
    const run = inShop({ coins: 100, skills }, [offer({ id: 'tranPhu' }), offer({ id: 'saNhan' })])
    expect(buy(run, 0)!.skills[1]).toEqual(skill('tranPhu', 2))
    expect(buy(run, 0)!.skills).toHaveLength(6)
    expect(buy(run, 1)).toBeNull()
  })
})

describe('bán và ghép', () => {
  test('bán được nửa giá, không bán được chiêu cuối cùng', () => {
    const run = inShop({ skills: [skill('lienLoi'), skill('tranPhu', 2)] })
    const after = sell(run, 1)!
    expect(after.skills).toEqual([skill('lienLoi')])
    expect(after.coins).toBe(sellPrice(skill('tranPhu', 2)))
    expect(sell(after, 0)).toBeNull()
    expect(sell(run, 5)).toBeNull()
  })

  test('ghép hai chiêu giống nhau cùng cấp', () => {
    const run = inShop({ skills: [skill('lienLoi'), skill('tranPhu'), skill('lienLoi')] })
    expect(merge(run, 0, 2)!.skills).toEqual([skill('lienLoi', 2), skill('tranPhu')])
    expect(merge(run, 0, 1)).toBeNull()
    expect(merge({ ...run, phase: 'battle' }, 0, 2)).toBeNull()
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

  test('đổi hàng trừ bạc theo giá tăng dần và giữ món khóa', () => {
    const kept: Offer = offer({ id: 'thienKiep', locked: true })
    const run = inShop({ coins: 100 }, [kept, offer(), offer(), offer()])
    const once = reroll(run)!
    const twice = reroll(once)!
    expect(once.coins).toBe(100 - rerollPrice(1, 0))
    expect(twice.coins).toBe(once.coins - rerollPrice(1, 1))
    expect(twice.shop!.rerolls).toBe(2)
    expect(twice.shop!.offers[0]).toEqual(kept)
  })

  test('khóa cả bốn món thì không đổi được, còn một món đã bán thì được', () => {
    const locked = offer({ locked: true })
    expect(reroll(inShop({ coins: 100 }, [locked, locked, locked, locked]))).toBeNull()
    expect(reroll(inShop({ coins: 100 }, [locked, locked, locked, offer({ sold: true })]))).not.toBeNull()
  })

  test('thiếu bạc thì không đổi được', () => {
    expect(reroll(inShop({ coins: 1 }))).toBeNull()
    expect(reroll({ ...inShop({ coins: 100 }), phase: 'battle' })).toBeNull()
  })

  test('món khóa còn nguyên ở tiệm màn sau, số lần đổi về 0', () => {
    const run = toggleLock(reroll(inShop({ coins: 100 }))!, 2)!
    const battle = nextWave(run)
    expect(battle.shop).toEqual(run.shop)
    const next = finishWave(battle, clearedWorld(battle))
    expect(next.shop!.offers[2]).toEqual(run.shop!.offers[2])
    expect(next.shop!.rerolls).toBe(0)
  })
})

describe('tất định và bất biến', () => {
  function play(seed: number): Run {
    let run = finishWave(startRun('truongCo', 'loanVo', seed), clearedWorld(startRun('truongCo', 'loanVo', seed), 100))
    run = reroll(run)!
    run = buy(run, 0) ?? run
    run = nextWave(run)
    return finishWave(run, clearedWorld(run, 100))
  }

  test('cùng seed và cùng thao tác cho cùng kết quả', () => {
    expect(play(3)).toEqual(play(3))
    expect(play(3).shop).not.toEqual(play(4).shop)
  })

  test('mỗi lượt rút hàng khác nhau', () => {
    const first = finishWave(startRun('truongCo', 'loanVo', 3), clearedWorld(startRun('truongCo', 'loanVo', 3), 100))
    const rerolled = reroll(first)!
    const second = finishWave(nextWave(first), clearedWorld(nextWave(first)))
    expect(rerolled.shop!.offers).not.toEqual(first.shop!.offers)
    expect(second.shop!.offers).not.toEqual(first.shop!.offers)
  })

  test('không thao tác nào sửa ván cũ', () => {
    const run = deepFreeze(
      inShop({ coins: 100, skills: [skill('lienLoi'), skill('lienLoi')] }, [offer({ id: 'tranPhu' })]),
    )
    expect(() => {
      buy(run, 0)
      sell(run, 0)
      merge(run, 0, 1)
      toggleLock(run, 0)
      reroll(run)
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
