import { describe, expect, test } from 'vitest'
import { spawnEnemy } from '../../../src/sim/enemies'
import { LINE_WIDTH, spawnTelegraph } from '../../../src/sim/telegraphs'
import type { SimEvent } from '../../../src/sim/world'
import { arena, lost, watch } from './bossArena'

describe('vùng báo', () => {
  function attacker() {
    const world = arena(1)
    const source = spawnEnemy(world, 'chumTinh', 0, 0)!
    source.speed = 0
    return { world, source }
  }

  test('từ chối báo trước ngắn hơn 0,7 giây', () => {
    const { world, source } = attacker()

    expect(() => spawnTelegraph(world, { shape: 'circle', x: 0, y: 0, size: 10, duration: 0.69, attacker: source })).toThrow()
  })

  test.each([
    [LINE_WIDTH / 2 + 9, true],
    [LINE_WIDTH / 2 + 11, false],
  ])('đường báo có sát thương: lệch %i px thì trúng: %s', (offset, hit) => {
    const { world, source } = attacker()
    const x = world.hero.x - 100
    const y = world.hero.y - offset
    spawnTelegraph(world, { shape: 'line', x, y, size: 200, duration: 0.8, damage: 20, attacker: source })
    const events: SimEvent[] = []
    watch(world, 0.75, () => events.push(...world.events))
    expect(lost(world)).toBe(0)
    watch(world, 0.1, () => events.push(...world.events))

    expect(lost(world) > 0).toBe(hit)
    expect(events.filter((event) => event.type === 'lineStrike')).toEqual([
      { type: 'lineStrike', x, y, angle: 0, length: 200 },
    ])
  })
})
