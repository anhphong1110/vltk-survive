import { describe, expect, test } from 'vitest'
import { bindBuff, learn, undoLearn } from '../../src/sim/arts'
import { createBattle, finishWave, nextWave, type Run } from '../../src/sim/run'
import { restEvents } from '../../src/sim/runEvents'
import type { SlotId } from '../../src/data/trees/types'
import { clearedWorld, inShop } from './runs'

const resting = (overrides: Partial<Run> = {}) => inShop({ exp: 100_000, ...overrides })

function learnAll(run: Run, ...slots: SlotId[]): Run {
  return slots.reduce((current, slot) => learn(current, slot)!, run)
}

const toBuffA: SlotId[] = ['root', 'sharedBuff', 'root', 'root', 'skillA', 'skillA', 'skillA', 'skillA', 'buffA']

describe('học chiêu', () => {
  test('trừ kinh nghiệm, tăng cấp và vào trận với chiêu mới', () => {
    const after = learn(resting({ exp: 100 }), 'root')!
    expect(after.learned).toEqual({ root: 2 })
    expect(after.exp).toBe(25)
    expect(createBattle(nextWave(after)).skills).toEqual([{ skillId: 'lienLoi', level: 2 }])
  })

  test('thiếu điều kiện, thiếu kinh nghiệm hoặc đang đánh thì không học được', () => {
    expect(learn(resting(), 'skillA')).toBeNull()
    expect(learn(resting({ exp: 74 }), 'root')).toBeNull()
    expect(learn(resting({ phase: 'battle' }), 'root')).toBeNull()
  })

  test('cường hóa vào trận', () => {
    const run = learnAll(resting(), ...toBuffA, 'buffA', 'perkA')
    expect(createBattle(nextWave(run)).build.perks).toEqual({ duAm: 1 })
  })
})

describe('hoàn lại', () => {
  test('hoàn lại từng lần nâng, trả đủ kinh nghiệm và ô gắn buff; sang màn mới thì hết hoàn', () => {
    const start = resting({ exp: 1000 })
    const upgraded = learn(start, 'root')!
    const buffed = learn(upgraded, 'sharedBuff')!
    expect(buffed.bindings).toEqual(['tuLoi', null])

    const once = undoLearn(buffed)!
    expect(once).toEqual(upgraded)
    expect(undoLearn(once)).toEqual(start)
    expect(undoLearn(start)).toBeNull()

    const battle = nextWave(buffed)
    expect(undoLearn(battle)).toBeNull()
    const nextRest = finishWave(battle, clearedWorld(battle))
    expect(undoLearn(nextRest)).toBeNull()
  })

  test('hoàn lại một cấp không đụng tới ô gắn đã đổi tay', () => {
    const run = learnAll(resting(), 'root', 'sharedBuff', 'root')
    const moved = bindBuff(run, 1, 'tuLoi')!
    expect(undoLearn(moved)!.bindings).toEqual([null, 'tuLoi'])
  })
})

describe('gắn buff', () => {
  const two = () => learnAll(resting(), ...toBuffA)
  const three = () => learnAll(two(), 'skillB', 'skillB', 'skillB', 'skillB', 'buffB')

  test('buff đầu tiên vào nút trái, buff thứ hai vào nút phải, buff thứ ba không tự vào', () => {
    expect(two().bindings).toEqual(['tuLoi', 'trongTran'])
    expect(three().bindings).toEqual(['tuLoi', 'trongTran'])
  })

  test('gắn buff đang ở nút kia thì hai nút đổi chỗ', () => {
    expect(bindBuff(two(), 0, 'trongTran')!.bindings).toEqual(['trongTran', 'tuLoi'])
    expect(bindBuff(three(), 1, 'hoThanPhu')!.bindings).toEqual(['tuLoi', 'hoThanPhu'])
  })

  test('không gắn được buff chưa học', () => {
    expect(bindBuff(two(), 0, 'hoThanPhu')).toBeNull()
    expect(bindBuff(two(), 0, 'tuLoi')).toBeNull()
  })

  test('buff đã gắn vào trận đúng nút và đúng cấp', () => {
    const run = bindBuff(learnAll(two(), 'sharedBuff'), 1, 'tuLoi')!
    expect(createBattle(nextWave(run)).buffs).toMatchObject([
      { id: 'trongTran', level: 1 },
      { id: 'tuLoi', level: 2 },
    ])
  })
})

describe('chiêu lên cấp 10', () => {
  const maxed = () => learnAll(resting(), ...Array<SlotId>(9).fill('root'))

  test('rời lần nghỉ thì báo cấp chiêu cao nhất, không tính buff', () => {
    expect(restEvents(maxed())).toEqual([{ type: 'ranked', level: 10 }])
    expect(restEvents(learnAll(resting(), 'root', 'sharedBuff', 'sharedBuff', 'sharedBuff'))).toEqual([{ type: 'ranked', level: 2 }])
  })

  test('nâng lên cấp 10 rồi hoàn lại thì restEvents không có ranked 10', () => {
    expect(restEvents(undoLearn(maxed())!)).toEqual([{ type: 'ranked', level: 9 }])
  })

  test('ở sân tập không báo', () => {
    expect(restEvents({ ...maxed(), training: true })).toEqual([])
  })
})
