import { describe, expect, test } from 'vitest'
import { sceneOfWave } from '../../src/art/manifest.ts'
import { BACKDROPS, type Area } from '../../src/art/scenery/stage.ts'
import { drawGround } from '../../src/battle/draw/ground.ts'
import { STRONGEST_SHAKE_SU } from '../../src/battle/geometry/shake.ts'
import { LAYER_ORDER, type LayerName } from '../../src/battle/layers.ts'
import type { Point } from '../../src/art/point.ts'
import { createWorldSnapshot } from '../../src/contracts/snapshot.ts'
import { recordLayers, type Drawn } from './recorder.ts'

const VIEW: Point & Area = { x: -640, y: -360, w: 1280, h: 720 }

const paint = (wave: number, lean = false, view = VIEW, seconds = 3) => {
  const recorded = recordLayers()
  drawGround(recorded.layers, { ...createWorldSnapshot(), wave }, seconds, lean, view)
  return recorded
}

const fallSpeeds = (wave: number) => {
  const view = { x: 0, y: 0, w: 1280, h: 720 }
  const dt = 0.05
  const heights = (seconds: number) =>
    paint(wave, false, view, seconds).drawn('weather').map((item) => {
      if (item.kind === 'line') return item.from.y
      if (item.kind === 'shape') return item.y
      throw new Error(`unexpected ${item.kind}`)
    })
  const later = heights(3 + dt)
  return heights(3).map((y, index) => (((later[index]! - y) % view.h) + view.h) % view.h / dt)
}

const only = <Kind extends Drawn['kind']>(drawn: readonly Drawn[], kind: Kind) =>
  drawn.filter((item): item is Extract<Drawn, { kind: Kind }> => item.kind === kind)

test.each([1, 5, 8, 16, 24])('wave %i shows the backdrop of its scene', (wave) => {
  const backdrops = only(paint(wave).drawn('backdrop'), 'sprite')

  expect(backdrops.map(({ key }) => key)).toEqual([BACKDROPS[sceneOfWave(wave).key]])
})

test('the backdrop covers the arena and its margin without stretching', () => {
  const [backdrop] = only(paint(1).drawn('backdrop'), 'sprite')
  const { width = 0, height = 0 } = backdrop!.options

  expect(backdrop!.x - width / 2).toBeLessThanOrEqual(-1320)
  expect(backdrop!.x + width / 2).toBeGreaterThanOrEqual(1320)
  expect(backdrop!.y - height / 2).toBeLessThanOrEqual(-910.8)
  expect(backdrop!.y + height / 2).toBeGreaterThanOrEqual(910.8)
  expect(width / height).toBeCloseTo(16 / 9)
})

test('the backdrop leaves no bare edge when the hardest shake hits at the margin', () => {
  const [backdrop] = only(paint(1).drawn('backdrop'), 'sprite')
  const { width = 0, height = 0 } = backdrop!.options

  expect(width / 2).toBeGreaterThanOrEqual(1320 + STRONGEST_SHAKE_SU)
  expect(height / 2).toBeGreaterThanOrEqual(910.8 + STRONGEST_SHAKE_SU)
})

describe('weather', () => {
  test('rain streaks fall on wave 5, fewer when lean', () => {
    const streaks = only(paint(5).drawn('weather'), 'line')

    expect(streaks.length).toBeGreaterThan(only(paint(5, true).drawn('weather'), 'line').length)
    expect(only(paint(5, true).drawn('weather'), 'line').length).toBeGreaterThan(0)
    for (const { from, to, width, color, alpha } of streaks) {
      expect([to.x - from.x, to.y - from.y]).toEqual([expect.closeTo(-6), expect.closeTo(22)])
      expect([width, color, alpha]).toEqual([2, 0xafcde6, 0.34])
    }
  })

  test('snow falls on wave 16, fewer when lean', () => {
    const flakes = only(paint(16).drawn('weather'), 'shape')

    expect(flakes.length).toBeGreaterThan(only(paint(16, true).drawn('weather'), 'shape').length)
    expect(only(paint(16, true).drawn('weather'), 'shape').length).toBeGreaterThan(0)
    for (const { shape, width, height, color, alpha } of flakes) {
      expect([shape, color, alpha]).toEqual(['disc', 0xe8f0f6, 0.6])
      expect(width >= 4 && width <= 6.4 && height === width).toBe(true)
    }
    expect(only(paint(16).drawn('weather'), 'line')).toEqual([])
  })

  test.each([
    ['rain', 5, 760, 1000],
    ['snow', 16, 52, 106],
  ])('%s falls at its stage speed', (_, wave, slowest, fastest) => {
    const speeds = fallSpeeds(wave)

    expect(Math.min(...speeds)).toBeCloseTo(slowest)
    expect(Math.max(...speeds)).toBeCloseTo(fastest)
  })

  test.each([1, 8, 24])('wave %i is dry', (wave) => {
    expect(paint(wave).drawn('weather')).toEqual([])
  })

  test('covers a larger view with more drops, at the same density', () => {
    const streaks = (w: number, h: number) => paint(5, false, { x: 0, y: 0, w, h }).drawn('weather').length

    expect(streaks(2560, 1440)).toBeCloseTo(streaks(1280, 720) * 4, -1)
  })

  test('fills the view it is given', () => {
    const view = { x: 200, y: -900, w: 500, h: 1100 }
    const starts = only(paint(5, false, view).drawn('weather'), 'line').map(({ from }) => from)

    for (const { x, y } of starts) {
      expect(x >= view.x && x <= view.x + view.w && y >= view.y && y <= view.y + view.h).toBe(true)
    }
    expect(Math.max(...starts.map(({ y }) => y))).toBeGreaterThan(view.y + view.h * 0.9)
  })
})

test('warnings stay above skill effects and below the figures', () => {
  const at = (name: LayerName) => LAYER_ORDER.indexOf(name)
  for (const effects of ['playerFields', 'groundEffects', 'groundGlow', 'airUnderWarnings', 'airGlowUnderWarnings', 'hostileFields'] as const) {
    expect(at(effects), effects).toBeLessThan(at('telegraphs'))
  }
  expect(at('telegraphs')).toBeLessThan(at('figures'))
})
