import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, test, vi } from 'vitest'
import { useHeroFrames } from '../../src/art/figures/hero.ts'
import { createPhaserBattleRenderer } from '../../src/battle/phaserBattleRenderer.ts'
import { affixBit } from '../../src/contracts/enemies.ts'
import { createWorldSnapshot, ENTITY_FLAGS, type WorldSnapshot } from '../../src/contracts/snapshot.ts'
import { recordLayers, type Drawn } from './recorder.ts'

const host = vi.hoisted(() => ({ layers: null as unknown }))

vi.mock('../../src/battle/phaser/host.ts', () => ({
  createPhaserHost: () => ({
    get layers() {
      return host.layers
    },
    visibleImages: 0,
    step() {},
    dispose() {},
  }),
}))

beforeAll(() => {
  useHeroFrames(JSON.parse(readFileSync('public/assets/art/hero/frames.json', 'utf8')))
})

const createRenderer = () => createPhaserBattleRenderer({} as HTMLCanvasElement, () => {})

const render = (renderer: ReturnType<typeof createRenderer>, world: WorldSnapshot) => {
  const recorded = recordLayers()
  host.layers = recorded.layers
  renderer.render({ world, interpolation: 1 }, 0)
  return recorded.drawn
}

const elitesAt = (...xs: number[]): WorldSnapshot => {
  const world = createWorldSnapshot()
  world.hostileKinds = ['enemy:cuocPhi']
  const { enemies } = world
  enemies.count = xs.length
  xs.forEach((x, slot) => {
    enemies.uid[slot] = slot + 1
    enemies.x[slot] = enemies.previousX[slot] = x
    enemies.flags[slot] = ENTITY_FLAGS.elite
    enemies.radius[slot] = 16
  })
  enemies.affixMask[0] = affixBit('lienKet')
  return world
}

type Line = Extract<Drawn, { kind: 'line' }>

const tetherEnds = (drawn: (layer: 'status') => Drawn[]) =>
  drawn('status')
    .filter((item): item is Line => item.kind === 'line')
    .map(({ from, to }) => [from.x, to.x])

describe('battle renderer', () => {
  test('draws warnings and ground fields', () => {
    const world = createWorldSnapshot()
    world.effectKinds = ['loiTrong']
    world.telegraphs.count = world.fields.count = 1
    world.telegraphs.extentA[0] = world.fields.radius[0] = 80

    const drawn = render(createRenderer(), world)

    expect(drawn('telegraphs')).not.toEqual([])
    expect(drawn('playerFields')).not.toEqual([])
  })

  test('starts each battle without the last one’s tethers', () => {
    const renderer = createRenderer()
    expect(tetherEnds(render(renderer, elitesAt(0, 200, 100)))).toEqual([[0, 100]])

    expect(tetherEnds(render(renderer, elitesAt(0, 50, 100)))).toEqual([[0, 50]])
  })
})
