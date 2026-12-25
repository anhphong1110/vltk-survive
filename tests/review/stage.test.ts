import { describe, expect, it } from 'vitest'
import { crowd, sceneKey, tick, weather, type Stage } from '../../review/truc-lam/stage'

describe('cảnh Trúc Lâm', () => {
  it('ba vùng theo ải, mưa chỉ ở ải 5, sân tập ban ngày', () => {
    expect(([5, 6, 7, 8, 14, 15, 20] as const).map(sceneKey)).toEqual(['rain', 'day', 'day', 'town', 'town', 'snow', 'snow'])
    expect(([1, 4, 'practice'] as const).map(sceneKey)).toEqual(['day', 'day', 'day'])
  })

  it('không giữ mưa hoặc tích lũy thời gian khi dừng', () => {
    expect(([4, 5, 'practice', 5, 1] as const).map(weather)).toEqual(['day', 'rain', 'day', 'rain', 'day'])
    expect([4, 5, 6, 'practice'].map(x => weather(x as Stage))).toEqual(['day', 'rain', 'day', 'day'])
    expect(tick(tick(2, 90, true), 0.02, false)).toBeCloseTo(2.02)
    expect(tick(2, 90, false)).toBeCloseTo(2.05)
  })

  it('không sinh quái ra ngoài sân', () => {
    const points = crowd(300)
    expect(points).toHaveLength(300)
    expect(points.every(p => p.x >= 0 && p.x < 960 && p.y >= 0 && p.y < 540)).toBe(true)
    expect(crowd(12)).toEqual(crowd(12))
  })
})
