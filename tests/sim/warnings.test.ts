import { expect, test } from 'vitest'
import { spawnEnemy } from '../../src/sim/enemies'
import { spawnTelegraph } from '../../src/sim/telegraphs'
import { quietWorld } from './setup'

test('chỉ đòn báo trước của boss mới phát tiếng cảnh báo', () => {
  const world = quietWorld(15)
  const [boss] = world.enemies
  const lion = spawnEnemy(world, 'suTuDa', 10, 20)!
  const warnFrom = (attacker: typeof boss) => {
    world.events.length = 0
    spawnTelegraph(world, { shape: 'circle', x: 30, y: 40, size: 50, duration: 1, attacker })
    return world.events
  }

  expect(warnFrom(lion)).toEqual([])
  expect(warnFrom(boss)).toEqual([{ type: 'warning', x: 30, y: 40 }])
})
