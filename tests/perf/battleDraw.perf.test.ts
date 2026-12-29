import { readFileSync } from 'node:fs'
import { beforeAll, expect, test, vi } from 'vitest'
import { useHeroFrames } from '../../src/art/figures/heroArt.ts'
import type { EffectPlayer } from '../../src/battle/effects/effectPlayer.ts'
import { LAYER_ORDER, type BattleLayers, type Painter } from '../../src/battle/layers.ts'
import { createPhaserBattleRenderer } from '../../src/battle/phaserBattleRenderer.ts'
import type { SimEvent } from '../../src/contracts/simEvents.ts'
import type { HeroBuild } from '../../src/shell/battleRenderer.ts'
import { createWorstCaseWorld } from '../unit/render.fixtures.ts'
import { bareBuild } from '../battle/bareBuild.ts'

const WARM_UP_FRAMES = 120
const MEASURED_FRAMES = 600
const FRAME_MS = 16
const EFFECT_CAP = 140
const BUDGET_MS = 4
const RAIN_WAVE = 5

const probe = vi.hoisted(() => ({ layers: null as unknown, effects: null as unknown }))

vi.mock('../../src/battle/phaser/host.ts', () => ({
  createPhaserHost: () => ({
    get layers() {
      return probe.layers
    },
    visibleImages: 0,
    drawCalls: 0,
    art: { has: () => true },
    step() {},
    dispose() {},
  }),
}))

vi.mock('../../src/battle/effects/effectPlayer.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/battle/effects/effectPlayer.ts')>()
  return { createEffectPlayer: () => (probe.effects = actual.createEffectPlayer()) }
})

beforeAll(() => {
  useHeroFrames('huyenLoi', JSON.parse(readFileSync('public/assets/art/hero/frames.json', 'utf8')))
})

function createCountingLayers() {
  let calls = 0
  const count = () => {
    calls++
  }
  const painter: Painter = { draw: count, line: count, sprite: count, polygon: count, outline: count }
  return {
    layers: Object.fromEntries(LAYER_ORDER.map((name) => [name, painter])) as unknown as BattleLayers,
    take() {
      const taken = calls
      calls = 0
      return taken
    },
  }
}

const build: HeroBuild = bareBuild({ buffSkills: [{ skillId: 'hoTheLoiCuong', level: 1 }] })

const thunder: SimEvent = { type: 'skillStrikeLanded', skillId: 'thienTeTanLoi', x: 0, z: 0, radiusScale: 1 }
const chainedCrit: SimEvent = {
  type: 'enemyDamaged', enemyUid: 1, x: 40, z: 40, amount: 1, element: 'tho', critical: true, skillId: 'lienLoi',
}
const STRIKES_PER_FRAME = 8
const EVENTS = [...Array.from({ length: STRIKES_PER_FRAME }, () => thunder), chainedCrit]

test('draws the worst case battle within the frame budget without piling up work', () => {
  const counting = createCountingLayers()
  probe.layers = counting.layers
  const world = createWorstCaseWorld()
  world.wave = RAIN_WAVE
  world.hero.buffRemainingSeconds[0] = 60
  const renderer = createPhaserBattleRenderer({} as HTMLCanvasElement)
  renderer.camera.resize(1280, 720)
  renderer.applyMotionSettings({ graphicsQuality: 'high', screenShake: true, reducedMotion: false })

  const durations: number[] = []
  const drawCalls: number[] = []
  for (let frame = 1; frame <= WARM_UP_FRAMES + MEASURED_FRAMES; frame++) {
    const nowMs = frame * FRAME_MS
    world.tick = frame
    world.elapsedSeconds = nowMs / 1000
    const started = performance.now()
    for (const event of EVENTS) renderer.showEvent(event, world, build, nowMs, 'high')
    renderer.render({ world, interpolation: 0.5 }, nowMs)
    const elapsed = performance.now() - started
    const calls = counting.take()
    if (frame <= WARM_UP_FRAMES) continue
    durations.push(elapsed)
    drawCalls.push(calls)
    expect((probe.effects as EffectPlayer).size).toBe(EFFECT_CAP)
  }

  durations.sort((a, b) => a - b)
  const p95 = durations[Math.ceil(durations.length * 0.95) - 1]!
  console.log(`battle draw p95 ${p95.toFixed(2)} ms, ${Math.max(...drawCalls)} draw commands`)
  expect(p95).toBeLessThan(BUDGET_MS)
  expect(drawCalls[0]).toBeGreaterThan(1000)
  expect(Math.max(...drawCalls)).toBeLessThanOrEqual(drawCalls[0]!)
})
