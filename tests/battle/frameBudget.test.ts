import { expect, test } from 'vitest'
import { createFrameBudget, type FrameBudget } from '../../src/battle/frameBudget.ts'

const FAST = 1000 / 60
const SLOW = 25

function play(budget: FrameBudget, frameMs: number, seconds: number): void {
  for (let spent = 0; spent < seconds * 1000; spent += frameMs) budget.record(frameMs)
}

function started(): FrameBudget {
  const budget = createFrameBudget()
  budget.record(FAST)
  return budget
}

test('60 Hz không giảm hạt, trung bình trên 18 ms trong một giây thì giảm', () => {
  const budget = started()

  play(budget, FAST, 10)
  expect(budget.lean).toBe(false)
  play(budget, 17.9, 3)
  expect(budget.lean).toBe(false)
  play(budget, 18.2, 3)
  expect(budget.lean).toBe(true)
})

test('một khung giật đơn lẻ không giảm hạt', () => {
  const budget = started()

  play(budget, FAST, 0.5)
  budget.record(60)
  play(budget, FAST, 2)

  expect(budget.lean).toBe(false)
})

test('khung đầu sau khi tạm dừng hoặc ẩn tab không tính', () => {
  const budget = createFrameBudget()
  budget.record(200)
  play(budget, FAST, 2)
  play(budget, FAST, 0.9)
  budget.interrupt()
  budget.record(240)
  play(budget, FAST, 2)

  expect(budget.lean).toBe(false)
})

test('bỏ hai khung khi vừa tạo trận nên khung dựng cảnh không tính', () => {
  const budget = createFrameBudget()
  budget.interrupt(2)
  budget.record(FAST)
  budget.record(150)
  play(budget, FAST, 1)

  expect(budget.lean).toBe(false)
})

test('máy chạy đều dưới 4 khung mỗi giây vẫn giảm hạt', () => {
  const budget = started()

  play(budget, 300, 3)

  expect(budget.lean).toBe(true)
})

test('một khung rất dài sau khi ẩn tab không giảm hạt', () => {
  const budget = started()
  play(budget, FAST, 0.5)
  budget.record(5000)
  play(budget, FAST, 2)

  expect(budget.lean).toBe(false)
})

test('đã nhiều lần tái phát, thỉnh thoảng giật một khung vẫn vẽ đủ lại được', () => {
  const budget = started()
  for (let elapsed = 0; elapsed < 600_000; ) {
    const frameMs = budget.lean ? FAST : SLOW
    budget.record(frameMs)
    elapsed += frameMs
  }
  let total = 0
  let leanTime = 0

  for (let sinceHitch = 0; total < 600_000; ) {
    const frameMs = sinceHitch >= 30_000 ? 120 : FAST
    sinceHitch = frameMs === FAST ? sinceHitch + frameMs : 0
    budget.record(frameMs)
    total += frameMs
    if (budget.lean) leanTime += frameMs
  }

  expect(leanTime / total).toBeLessThan(0.3)
})

test('khung nhanh trở lại vài giây thì vẽ đủ lại', () => {
  const budget = started()
  play(budget, SLOW, 2)

  play(budget, FAST, 2)
  expect(budget.lean).toBe(true)
  play(budget, FAST, 2)
  expect(budget.lean).toBe(false)
})

test('máy chỉ nhanh khi đã giảm hạt thì càng lúc càng lâu mới thử lại', () => {
  const budget = started()
  let lean = false
  let switches = 0

  for (let elapsed = 0; elapsed < 120_000; ) {
    const frameMs = budget.lean ? FAST : SLOW
    budget.record(frameMs)
    elapsed += frameMs
    if (budget.lean !== lean) switches++
    lean = budget.lean
  }

  expect(switches).toBeLessThanOrEqual(12)
  expect(budget.lean).toBe(true)
})
