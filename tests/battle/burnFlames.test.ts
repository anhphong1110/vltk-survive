import { describe, expect, test, vi } from 'vitest'
import { sheetFile } from '../../src/art/effects/vfxSheets.ts'
import { createFlameRoom } from '../../src/battle/effects/gearEffects.ts'
import { createPhaserBattleRenderer } from '../../src/battle/phaserBattleRenderer.ts'
import { createWorldSnapshot, ENTITY_FLAGS } from '../../src/contracts/snapshot.ts'
import { bareBuild } from './bareBuild.ts'
import { recordLayers } from './recorder.ts'

const host = vi.hoisted(() => ({ layers: null as unknown }))

vi.mock('../../src/battle/phaser/host.ts', () => ({
  createPhaserHost: () => ({
    get layers() {
      return host.layers
    },
    numbers: null,
    drawCalls: 0,
    visibleImages: 0,
    art: { has: () => false },
    step() {},
    dispose() {},
  }),
}))

const WIELDER = bareBuild({ gear: { legendaryEffectIds: ['amDuongBoi'], weaponElement: 'hoa' } })
const FLOOD_MS = 600

const burning = () => {
  const world = createWorldSnapshot()
  world.hero.hp = world.hero.maxHp = 100
  const { enemies } = world
  enemies.count = 5
  for (let slot = 0; slot < enemies.count; slot++) {
    enemies.uid[slot] = slot + 1
    enemies.x[slot] = enemies.previousX[slot] = 100 * (slot + 1)
    enemies.flags[slot] = ENTITY_FLAGS.burning
  }
  return world
}

const fight = () => {
  const renderer = createPhaserBattleRenderer({} as HTMLCanvasElement)
  renderer.applyMotionSettings({ graphicsQuality: 'high', screenShake: false })
  let world = burning()
  const flood = (times: number, nowMs: number) => {
    for (let count = 0; count < times; count++) {
      renderer.showEvent({ type: 'legendaryTriggered', effectId: 'muLongHac', x: 0, z: 0 }, world, WIELDER, nowMs, 'high')
    }
  }
  const flamesAt = (nowMs: number) => {
    const { layers, drawn } = recordLayers()
    host.layers = layers
    renderer.render({ world, interpolation: 1 }, nowMs)
    expect(renderer.perf.effectLoad.effects).toBeLessThanOrEqual(140)
    return new Set(
      (['groundEffects', 'airUnderWarnings', 'air'] as const)
        .flatMap((layer) => drawn(layer))
        .flatMap((item) => (item.kind === 'sprite' && item.key === sheetFile('fire/burning') ? [item.x] : [])),
    ).size
  }
  const nextBattle = () => {
    world = burning()
    flood(1, 1000)
  }
  flood(1, 1000)
  return { flood, flamesAt, nextBattle }
}

describe('burn flames while volleys fill the effect cap', () => {
  test('drop at once and return only after 500 ms of room', () => {
    const { flood, flamesAt } = fight()
    expect(flamesAt(2000)).toBe(5)

    flood(138, 10_000)

    expect(flamesAt(10_010)).toBe(2)
    expect(flamesAt(10_000 + FLOOD_MS - 10)).toBe(2)
    expect(flamesAt(10_000 + FLOOD_MS)).toBe(2)
    expect(flamesAt(10_000 + FLOOD_MS + 300)).toBe(2)
    expect(flamesAt(10_000 + FLOOD_MS + 489)).toBe(2)
    expect(flamesAt(10_000 + FLOOD_MS + 490)).toBe(5)
  })

  test('do not blink between two volleys less than 500 ms apart', () => {
    const { flood, flamesAt } = fight()
    flood(138, 10_000)
    const counts = [flamesAt(10_010), flamesAt(10_590), flamesAt(10_700), flamesAt(10_900)]

    flood(137, 10_950)
    counts.push(flamesAt(10_960))

    expect(counts).toEqual([2, 2, 2, 2, 2])
  })

  test('all show again as soon as a new battle starts', () => {
    const { flood, flamesAt, nextBattle } = fight()
    flood(139, 10_000)
    expect(flamesAt(10_010)).toBe(1)

    nextBattle()

    expect(flamesAt(10_020)).toBe(5)
  })
})

describe('the room left for flames', () => {
  test('rises only as far as the tightest moment of the last 500 ms', () => {
    const room = createFlameRoom()

    expect([room(9, 0), room(2, 100), room(5, 200), room(8, 400), room(8, 600), room(8, 700), room(8, 900)])
      .toEqual([9, 2, 2, 2, 5, 8, 8])
  })
})
