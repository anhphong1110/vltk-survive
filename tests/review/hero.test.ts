import { describe, expect, it } from 'vitest'
import frames from '../../review/truc-lam/assets/hero/frames.json'
import { layers, type Pose } from '../../review/truc-lam/hero'
import type { Dir } from '../../review/truc-lam/motion'

const dirs: Dir[] = [0, 1, 2, 3, 4, 5, 6, 7]
const tiers = [0, 1, 2, 3] as const
const known = (key: string) => Object.hasOwn(frames as Record<string, unknown>, key)

describe('khung Trương Cổ', () => {
  it('mọi hướng đều có khung và đổi thân không đặt lại chân', () => {
    for (const aim of dirs)
      for (const step of dirs)
        for (const tier of tiers)
          for (let i = 0; i < 8; i++) {
            const p = { aim, step, tier, seconds: (i + 0.5) / 14 }
            const run = layers({ ...p, motion: 'run' })
            const cast = layers({ ...p, motion: 'runCast' })
            expect(run).toContain(`lower/${aim}/${step}/${i}`)
            expect(cast).toContain(`lower/${aim}/${step}/${i}`)
            expect(cast).toContain(`upper/${aim}/runCast/${i}`)
            expect([...run, ...cast].every(known)).toBe(true)
          }
  })

  it('đổi hướng giữa bước lùi vẫn giữ pha', () => {
    expect(layers({ aim: 2, step: 2, tier: 3, seconds: 0.4, motion: 'runCast' })).toContain('lower/2/2/5')
    const back: Pose = { aim: 0, step: 4, tier: 1, seconds: 0.4, motion: 'run' }
    expect(layers(back)).toContain('lower/0/4/5')
    expect(layers({ ...back, motion: 'runCast' })).toContain('lower/0/4/5')
  })

  it('đủ tư thế tĩnh', () => {
    const counts = { idle: 4, cast: 3, dash: 1 } as const
    const rates = { idle: 5, cast: 15, dash: 1 } as const
    const keys: string[] = []
    for (const aim of dirs)
      for (const tier of tiers)
        for (const motion of ['idle', 'cast', 'dash'] as const)
          for (let i = 0; i < counts[motion]; i++)
            keys.push(...layers({ aim, tier, motion, step: null, seconds: (i + 0.5) / rates[motion] }))
    expect(keys.every(known)).toBe(true)
  })

  it('chân đứng yên khi bị chặn lúc đang chạy đánh', () => {
    const blocked = layers({ aim: 3, step: null, tier: 2, seconds: 0.4, motion: 'runCast' })
    expect(blocked).toContain('lower/3/idle/0')
    expect(blocked).toContain('upper/3/runCast/5')
  })
})
