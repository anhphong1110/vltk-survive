import { describe, expect, test } from 'vitest'
import { filesOf, type ArtGroup, type ZoneSceneId } from '../../src/art/artGroups.ts'
import type { Point } from '../../src/art/point.ts'
import type { Area } from '../../src/art/scenery/stage.ts'
import { drawGround } from '../../src/battle/draw/ground.ts'
import { STRONGEST_SHAKE_SU } from '../../src/battle/geometry/shake.ts'
import { zoneProps } from '../../src/battle/geometry/zoneLayout.ts'
import { LAYER_ORDER, type LayerName } from '../../src/battle/layers.ts'
import { createWorldSnapshot } from '../../src/contracts/snapshot.ts'
import { DEPTH_SCALE } from '../../src/shell/groundProjection.ts'
import { recordLayers, type Drawn } from './recorder.ts'

const VIEW: Point & Area = { x: -640, y: -360, w: 1280, h: 720 }
const WHOLE_ARENA: Point & Area = { x: -1320, y: -910.8, w: 2640, h: 1821.6 }
const HALF_DEPTH = 1200 * DEPTH_SCALE

const loaded = { has: (_: ArtGroup) => true }
const notLoaded = { has: (_: ArtGroup) => false }

const paint = (wave: number, lean = false, view = VIEW, seconds = 3, art = loaded) => {
  const recorded = recordLayers()
  drawGround(recorded.layers, { ...createWorldSnapshot(), wave }, seconds, lean, view, art)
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

const sprites = (drawn: readonly Drawn[]) => only(drawn, 'sprite')

const floorTiles = (view = WHOLE_ARENA) =>
  sprites(paint(1, false, view).drawn('backdrop')).filter(({ key }) => key.endsWith('/floor.webp'))

test.each<[number, ZoneSceneId]>([
  [1, 'trucLam'],
  [5, 'trucLamDem'],
  [6, 'trucLam'],
  [8, 'coTran'],
  [16, 'tuyetSon'],
  [24, 'maDien'],
])('wave %i paints the floor, border and props of %s', (wave, zone) => {
  const recorded = paint(wave, false, WHOLE_ARENA)
  const backdrop = sprites(recorded.drawn('backdrop')).map(({ key }) => key)
  const props = sprites(recorded.drawn('props')).map(({ key }) => key)

  expect(new Set(backdrop)).toEqual(new Set([`zones/${zone}/floor.webp`, `zones/${zone}/border.webp`]))
  expect(props.length).toBeGreaterThan(0)
  for (const key of props) expect(filesOf(`zone:${zone}`)).toContain(key)
})

test('the floor tiles cover the arena at their painted size', () => {
  const tiles = floorTiles()

  expect(tiles.length).toBe(16)
  for (const { options } of tiles) {
    expect([options.width, options.height, options.originX, options.originY]).toEqual([800, 552, 0, 0])
  }
  expect(Math.min(...tiles.map(({ x }) => x))).toBeLessThanOrEqual(-1320)
  expect(Math.max(...tiles.map(({ y, options }) => y + options.height!))).toBeGreaterThanOrEqual(910.8)
})

test('neighbouring floor tiles overlap by exactly one painted pixel', () => {
  const paintedPixel = 800 / 1600
  const tiles = floorTiles()
  const columns = [...new Set(tiles.map(({ x }) => x))].sort((a, b) => a - b)
  const rows = [...new Set(tiles.map(({ y }) => y))].sort((a, b) => a - b)

  columns.slice(1).forEach((x, index) => expect(columns[index]! + 800 - x).toBeCloseTo(paintedPixel))
  rows.slice(1).forEach((y, index) => expect(rows[index]! + 552 - y).toBeCloseTo(paintedPixel))
})

test('only the floor tiles in view are drawn', () => {
  expect(floorTiles({ x: 100, y: 100, w: 300, h: 300 }).map(({ x, y }) => [x, y])).toEqual([[0, 0]])
})

test('the floor reaches as far past the view as the screen can shake', () => {
  const view = { x: 5, y: 5, w: 790, h: 542 }
  const tiles = floorTiles(view)

  expect(Math.min(...tiles.map(({ x }) => x))).toBeLessThanOrEqual(view.x - STRONGEST_SHAKE_SU)
  expect(Math.min(...tiles.map(({ y }) => y))).toBeLessThanOrEqual(view.y - STRONGEST_SHAKE_SU)
  expect(Math.max(...tiles.map(({ x, options }) => x + options.width!)))
    .toBeGreaterThanOrEqual(view.x + view.w + STRONGEST_SHAKE_SU)
  expect(Math.max(...tiles.map(({ y, options }) => y + options.height!)))
    .toBeGreaterThanOrEqual(view.y + view.h + STRONGEST_SHAKE_SU)
})

test('a strip of border art runs along each edge, turned outwards', () => {
  const strips = sprites(paint(1, false, WHOLE_ARENA).drawn('backdrop')).filter(({ key }) => key.endsWith('border.webp'))
  const edge = (angle: number) => strips.filter(({ options }) => Math.abs(options.angle! - angle) < 1e-9)

  for (const { options } of strips) expect([options.width, options.height]).toEqual([800, 200])
  for (const { y } of edge(Math.PI)) expect(y).toBeCloseTo(-HALF_DEPTH - 100)
  for (const { y } of edge(0)) expect(y).toBeCloseTo(HALF_DEPTH + 100)
  for (const { x } of edge(Math.PI / 2)) expect(x).toBeCloseTo(-1300)
  for (const { x } of edge(-Math.PI / 2)) expect(x).toBeCloseTo(1300)
  for (const angle of [0, Math.PI, Math.PI / 2, -Math.PI / 2]) expect(edge(angle).length).toBeGreaterThanOrEqual(3)
})

test('props stand on their feet, mirrored as laid out', () => {
  const drawn = sprites(paint(1, false, WHOLE_ARENA).drawn('props'))
  const laidOut = zoneProps('trucLam')

  expect(drawn.length).toBeGreaterThan(laidOut.length / 2)
  for (const { key, x, y, options } of drawn) {
    const prop = laidOut.find(({ file, at }) => file === key && at.x === x && at.y === y)!
    expect(options).toMatchObject({
      width: prop.width, height: prop.height, originX: 0.5, originY: 1, flip: prop.mirror,
    })
  }
})

test('nothing outside the view is drawn', () => {
  const recorded = paint(1, false, { x: -200, y: -150, w: 400, h: 300 })

  expect(recorded.drawn('props')).toEqual([])
  expect(sprites(recorded.drawn('backdrop')).filter(({ key }) => key.endsWith('border.webp'))).toEqual([])
})

describe('before the art of the zone has arrived', () => {
  const fallback = () => paint(24, false, WHOLE_ARENA, 3, notLoaded)

  test('asks for no missing picture', () => {
    expect(sprites(fallback().drawn('backdrop'))).toEqual([])
    expect(fallback().drawn('props')).toEqual([])
  })

  test('fills the view and the shake around it with the color of the scene', () => {
    const [fill] = only(fallback().drawn('backdrop'), 'shape')

    expect(fill).toMatchObject({ shape: 'square', color: 0x211d2c, alpha: 1 })
    expect(fill!.x - fill!.width / 2).toBeLessThanOrEqual(WHOLE_ARENA.x - STRONGEST_SHAKE_SU)
    expect(fill!.y - fill!.height / 2).toBeLessThanOrEqual(WHOLE_ARENA.y - STRONGEST_SHAKE_SU)
    expect(fill!.x + fill!.width / 2).toBeGreaterThanOrEqual(WHOLE_ARENA.x + WHOLE_ARENA.w + STRONGEST_SHAKE_SU)
    expect(fill!.y + fill!.height / 2).toBeGreaterThanOrEqual(WHOLE_ARENA.y + WHOLE_ARENA.h + STRONGEST_SHAKE_SU)
  })

  test('lays a faint grid of 100 su squares so movement still shows', () => {
    const lines = only(fallback().drawn('backdrop'), 'line')
    const upright = lines.filter(({ from, to }) => from.x === to.x).map(({ from }) => from.x)
    const level = lines.filter(({ from, to }) => from.y === to.y).map(({ from }) => from.y)

    expect(upright).toContain(0)
    expect(level).toContain(0)
    upright.slice(1).forEach((x, index) => expect(x - upright[index]!).toBeCloseTo(100))
    level.slice(1).forEach((y, index) => expect(y - level[index]!).toBeCloseTo(100 * DEPTH_SCALE))
    expect(upright.length + level.length).toBe(lines.length)
    for (const { alpha } of lines) expect(alpha).toBeLessThan(0.15)
  })

  test('switches to the art in the frame its group arrives', () => {
    const art = { has: (group: ArtGroup) => group === 'zone:maDien' }

    expect(sprites(paint(24, false, VIEW, 3, art).drawn('backdrop')).length).toBeGreaterThan(0)
    expect(sprites(paint(1, false, VIEW, 3, art).drawn('backdrop'))).toEqual([])
  })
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

  test.each([1, 6, 8, 24])('wave %i is dry', (wave) => {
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

test('props stand above the backdrop and below everything that fights', () => {
  expect(LAYER_ORDER.slice(0, 2)).toEqual(['backdrop', 'props'])
})

test('warnings stay above skill effects and below the figures', () => {
  const at = (name: LayerName) => LAYER_ORDER.indexOf(name)
  for (const effects of ['playerFields', 'groundEffects', 'groundGlow', 'airUnderWarnings', 'airGlowUnderWarnings', 'hostileFields'] as const) {
    expect(at(effects), effects).toBeLessThan(at('telegraphs'))
  }
  expect(at('telegraphs')).toBeLessThan(at('figures'))
})
