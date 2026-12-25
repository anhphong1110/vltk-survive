import { describe, expect, test } from 'vitest'
import { run } from '../setup'
import { immortal, lost, watch } from './bossArena'

describe('Hồng Đăng Nương Tử', () => {
  test('mọi vòng đạn đều hở ít nhất 40 px ở khoảng cách 120 px', () => {
    const world = immortal(10)
    const gaps = new Set<string>()
    let volleys = 0
    watch(world, 45, () => {
      const fresh = world.shots.filter((shot) => shot.owner === 'enemy' && shot.remaining > 4.45)
      if (fresh.length === 0 || fresh[0].remaining < 4.47) return
      volleys++
      const angles = fresh.map((shot) => Math.atan2(shot.vy, shot.vx)).sort((a, b) => a - b)
      const spans = angles.map((angle, index) => (angles[(index + 1) % angles.length] - angle + Math.PI * 2) % (Math.PI * 2))
      const widest = Math.max(...spans)
      gaps.add(angles[spans.indexOf(widest)].toFixed(2))

      expect(fresh.length).toBeGreaterThanOrEqual(12)
      expect(2 * 120 * Math.sin(widest / 2) - 2 * fresh[0].radius).toBeGreaterThanOrEqual(40)
    })

    expect(volleys).toBeGreaterThan(10)
    expect(gaps.size).toBeGreaterThan(3)
  })

  test('đạn trúng người chơi đứng yên ngoài khe hở', () => {
    const world = immortal(10)
    run(world, 30)

    expect(lost(world)).toBeGreaterThan(0)
  })
})
