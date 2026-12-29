import { describe, expect, test, vi } from 'vitest'
import { filesOf, type ZoneSceneId } from '../../src/art/artGroups.ts'
import { releaseArt } from '../../src/art/load.ts'
import { StageCamera } from '../../src/battle/geometry/stageCamera.ts'
import { drawGround } from '../../src/battle/draw/ground.ts'
import { LAYER_ORDER, type BattleLayers } from '../../src/battle/layers.ts'
import { createArtLoader } from '../../src/battle/phaser/artLoader.ts'
import { createPainter, type LayerPainter } from '../../src/battle/phaser/painter.ts'

vi.mock('phaser', () => ({ BlendModes: { ADD: 1 } }))

interface FakeImage {
  texture: { key: string }
  visible: boolean
}

function fakeScene(initialTextures: readonly string[]) {
  const textures = new Set(initialTextures)
  const images: FakeImage[] = []
  const textureOf = (key: string) => ({ key: key === '__DEFAULT' || textures.has(key) ? key : '__MISSING' })
  const chainable = <T extends object>(object: T, methods: Record<string, (...args: never[]) => void> = {}): T => {
    const chain: T = new Proxy(object, {
      get(target, key) {
        if (key in target) return target[key as keyof T]
        return (...args: never[]) => {
          methods[String(key)]?.(...args)
          return chain
        }
      },
    })
    return chain
  }
  const newImage = (key: string) => {
    const image: FakeImage = { texture: textureOf(key), visible: true }
    images.push(image)
    return chainable(image, {
      setTexture: (next: string) => void (image.texture = textureOf(next)),
      setVisible: (visible: boolean) => void (image.visible = visible),
    })
  }
  const scene = {
    add: {
      image: (_x: number, _y: number, key: string) => newImage(key),
      container: () => chainable({}),
      graphics: () => chainable({}),
    },
    children: { getIndex: () => 0, moveTo: () => {} },
    textures: {
      getTextureKeys: () => [...textures],
      remove: (key: string) => void textures.delete(key),
    },
  }
  return { scene: scene as never, textures, images }
}

const FOE_SHEET = filesOf('zone:trucLam').find((file) => file.startsWith('foes/'))!
const WEDGE_COPY = `${FOE_SHEET}#0.5`
const OTHER_ZONE: ZoneSceneId = 'coTran'

function stage() {
  const drawable = ['square', 'disc', ...filesOf('zone:trucLam'), ...filesOf(`zone:${OTHER_ZONE}`), WEDGE_COPY]
  const fake = fakeScene(drawable)
  const painters = LAYER_ORDER.map((_, depth) => createPainter(fake.scene, depth))
  const layers = Object.fromEntries(LAYER_ORDER.map((name, index) => [name, painters[index]!])) as Record<
    (typeof LAYER_ORDER)[number],
    LayerPainter
  >
  const pending: (() => void)[] = []
  const art = createArtLoader(
    (_, done) => pending.push(() => done([])),
    () => {},
    (files) => releaseArt(fake.scene, files, painters),
  )
  art.commonArrived()
  const load = () => {
    while (pending.length > 0) pending.shift()!()
  }
  const camera = new StageCamera()
  camera.resize(1280, 720)
  const frame = (wave: number, extra: (layers: BattleLayers) => void = () => {}) => {
    painters.forEach((painter) => painter.begin())
    drawGround(layers, { wave }, 1, false, camera.stageView, art)
    extra(layers)
    painters.forEach((painter) => painter.end())
  }
  return { ...fake, art, load, frame }
}

const usesFoeArt = ({ props }: BattleLayers) => {
  props.sprite(FOE_SHEET, 0, 0, 0)
  props.sprite(WEDGE_COPY, 0, 0, 0)
  props.sprite(FOE_SHEET, 0, 0, 0, { matrix: { spin: 0, scaleX: 1, scaleY: 1, tilt: 0 } })
}

describe('released zone art', () => {
  test('is removed with its baked copies, and no pooled image keeps pointing at it', () => {
    const { art, load, frame, textures, images } = stage()
    art.want(['common', 'zone:trucLam'])
    load()
    frame(1, usesFoeArt)
    frame(1)

    art.want(['common', `zone:${OTHER_ZONE}`])

    expect([...textures].filter((key) => filesOf('zone:trucLam').includes(key.split('#')[0]!))).toEqual([])
    const expectOnlyLiveTextures = () => {
      for (const { texture, visible } of images) {
        if (texture.key === '__DEFAULT') expect(visible).toBe(false)
        else expect(textures.has(texture.key), texture.key).toBe(true)
      }
    }
    expectOnlyLiveTextures()
    frame(1)
    expectOnlyLiveTextures()
    load()
    frame(8)
    expectOnlyLiveTextures()
    expect(images.filter(({ visible }) => visible).length).toBeGreaterThan(0)
  })
})
