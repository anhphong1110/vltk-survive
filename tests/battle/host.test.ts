import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { StageCamera } from '../../src/battle/geometry/stageCamera.ts'
import { createPhaserHost } from '../../src/battle/phaser/host.ts'
import { createPainter } from '../../src/battle/phaser/painter.ts'
import { LAYER_ORDER } from '../../src/battle/layers.ts'

const stage = vi.hoisted(() => ({ scene: null as unknown }))

vi.mock('phaser', () => ({
  BlendModes: { ADD: 1 },
  Scale: { NONE: 0 },
  WEBGL: 2,
  Game: class {
    isRunning = true
    loop = { running: false, stop() {} }
    renderer = { gl: { drawElements() {}, drawArraysInstanced() {} } }
    scale = { resize() {} }
    step() {}
    destroy() {}
  },
}))

vi.mock('../../src/battle/phaser/battleScene.ts', () => ({
  BattleScene: class {
    constructor() {
      return stage.scene as object
    }
  },
}))

beforeEach(() => {
  vi.stubGlobal('window', { devicePixelRatio: 1, matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) })
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    disconnect() {}
  })
})

afterEach(() => vi.unstubAllGlobals())

interface Placed {
  x: number
  y: number
}

function fakeObject(): Placed {
  const object: Placed = { x: 0, y: 0 }
  const chain: Placed = new Proxy(object, {
    get(target, key) {
      if (key in target) return target[key as keyof Placed]
      return (x: number, y: number) => {
        if (key === 'setPosition') Object.assign(target, { x, y })
        return chain
      }
    },
  })
  return chain
}

function setUpStage() {
  const view = { scroll: { x: 0, y: 0 }, setSize() {}, setZoom() {}, setScroll: (x: number, y: number) => void (view.scroll = { x, y }) }
  const images: Placed[][] = []
  const graphics: Placed[] = []
  const painters = Object.fromEntries(
    LAYER_ORDER.map((name, depth) => {
      const owned: Placed[] = []
      images.push(owned)
      const scene = {
        add: {
          image: () => {
            const image = fakeObject()
            owned.push(image)
            return image
          },
          graphics: () => {
            const drawing = fakeObject()
            graphics.push(drawing)
            return drawing
          },
        },
      }
      return [name, createPainter(scene as never, depth)]
    }),
  ) as Record<(typeof LAYER_ORDER)[number], ReturnType<typeof createPainter>>
  stage.scene = { painters, artState: 'ready', cameras: { main: view } }
  const host = createPhaserHost({ width: 100, height: 100, style: {} } as HTMLCanvasElement, new StageCamera())
  const frame = (nowMs: number, shake: { x: number; y: number }) => {
    for (const painter of Object.values(painters)) painter.draw('disc', 10, 20, 4, 4, 0xffffff)
    host.step(nowMs, shake)
    const placed = (name: (typeof LAYER_ORDER)[number]) => {
      const layer = LAYER_ORDER.indexOf(name)
      return { image: { x: images[layer]![0]!.x, y: images[layer]![0]!.y }, shapes: { x: graphics[layer]!.x, y: graphics[layer]!.y } }
    }
    const onScreen = (name: (typeof LAYER_ORDER)[number]) => {
      const { image } = placed(name)
      return { x: image.x - view.scroll.x, y: image.y - view.scroll.y }
    }
    return { placed, onScreen }
  }
  return frame
}

test('shakes the view but holds the weather and status layers still on screen', () => {
  const frame = setUpStage()
  const still = frame(16, { x: 0, y: 0 })
  const before = { figures: still.onScreen('figures'), weather: still.onScreen('weather'), status: still.onScreen('status') }

  const shaking = frame(32, { x: 5, y: -3 })

  expect(shaking.onScreen('figures')).toEqual({ x: before.figures.x - 5, y: before.figures.y + 3 })
  expect(shaking.onScreen('weather')).toEqual(before.weather)
  expect(shaking.onScreen('status')).toEqual(before.status)
  expect(shaking.placed('status').shapes).toEqual({ x: 5, y: -3 })

  const settled = frame(48, { x: 0, y: 0 })

  expect(settled.onScreen('figures')).toEqual(before.figures)
  expect(settled.onScreen('status')).toEqual(before.status)
  expect(settled.placed('status').shapes).toEqual({ x: 0, y: 0 })
})
