import { expect, test, vi } from 'vitest'
import { createPainter } from '../../src/battle/phaser/painter.ts'

vi.mock('phaser', () => ({ BlendModes: { ADD: 1 } }))

interface Fake {
  kind: 'image' | 'container'
  state: Record<string, unknown[]>
  children?: Fake[]
  x: number
  y: number
}

function fakeScene() {
  const list: Fake[] = []
  const made: Fake[] = []
  const make = (kind: Fake['kind'], children?: Fake[]) => {
    const object: Fake = { kind, state: {}, children, x: 0, y: 0 }
    const chain: Fake = new Proxy(object, {
      get(target, key) {
        if (key in target) return target[key as keyof Fake]
        return (...args: unknown[]) => {
          target.state[String(key)] = args
          if (key === 'setPosition') [target.x, target.y] = args as [number, number]
          return chain
        }
      },
    })
    made.push(chain)
    list.push(chain)
    return chain
  }
  const scene = {
    add: {
      image: () => make('image'),
      container: (_x: number, _y: number, children: Fake[]) => {
        for (const child of children) list.splice(list.indexOf(child), 1)
        return make('container', children)
      },
      graphics: () => new Proxy({}, { get: () => () => scene.add.graphics() }),
    },
    children: {
      getIndex: (object: Fake) => list.indexOf(object),
      moveTo: (object: Fake, index: number) => {
        list.splice(list.indexOf(object), 1)
        list.splice(index, 0, object)
      },
    },
  }
  const visible = () => list.filter((object) => object.state.setVisible?.[0])
  return { scene: scene as never, made, list, visible }
}

const MATRIX = { spin: 0.4, scaleX: 2, scaleY: 0.5, tilt: -0.3 }

test('draws a ground matrix as a turned image inside a stretched, turned container', () => {
  const { scene, visible } = fakeScene()
  const painter = createPainter(scene, 3)

  painter.sprite('lane', 1, 10, 20, { originX: 0.1, originY: 0.7, scale: 1.5, angle: 0.2, matrix: MATRIX })

  const [frame] = visible()
  expect(frame).toMatchObject({ kind: 'container', x: 10, y: 20 })
  expect(frame!.state).toMatchObject({ setScale: [2, 0.5], setRotation: [0.4] })
  expect(frame!.children![0]!.state).toMatchObject({ setOrigin: [0.1, 0.7], setScale: [1.5] })
  expect(frame!.children![0]!.state.setRotation![0]).toBeCloseTo(-0.1)
})

test('reuses its containers and keeps the order things were drawn in', () => {
  const { scene, made, list } = fakeScene()
  const painter = createPainter(scene, 3)
  const drawFrame = (matrices: readonly boolean[]) => {
    painter.begin()
    matrices.forEach((matrix, index) => painter.sprite('lane', 0, index, 0, matrix ? { matrix: MATRIX } : {}))
    painter.end()
    return list.filter((object) => object.state.setVisible?.[0]).map(({ kind, x }) => [kind, x])
  }

  drawFrame([false, false, false])
  expect(drawFrame([true, false, true])).toEqual([['container', 0], ['image', 1], ['container', 2]])
  const built = made.length
  expect(drawFrame([true, false, true])).toEqual([['container', 0], ['image', 1], ['container', 2]])
  expect(made.length).toBe(built)
  expect(drawFrame([false, true])).toEqual([['image', 0], ['container', 1]])
  expect(drawFrame([true, false, true])).toEqual([['container', 0], ['image', 1], ['container', 2]])

  expect(made.filter(({ kind }) => kind === 'container')).toHaveLength(3)
})

test('shakes a container along with the images', () => {
  const { scene, visible } = fakeScene()
  const painter = createPainter(scene, 3)
  painter.sprite('lane', 0, 10, 20, { matrix: MATRIX })

  painter.end()
  painter.nudge(5, -3)

  expect(visible()[0]).toMatchObject({ x: 15, y: 17 })
})
