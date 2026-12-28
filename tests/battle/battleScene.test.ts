import { beforeEach, describe, expect, test, vi } from 'vitest'
import { BattleScene } from '../../src/battle/phaser/battleScene.ts'

const art = vi.hoisted(() => ({ missing: [] as string[], queued: [] as string[][] }))
const loader = vi.hoisted(() => ({ done: null as (() => void) | null, starts: 0 }))

vi.mock('phaser', () => ({
  Scene: class {
    load = {
      once: (_: string, done: () => void) => {
        loader.done = done
      },
      start: () => {
        loader.starts++
      },
    }
  },
}))

vi.mock('../../src/art/load.ts', () => ({
  loadArt: (_: unknown, files?: string[]) => files && art.queued.push([...files]),
  missingArt: () => art.missing,
  prepareArt: () => {},
}))

vi.mock('../../src/battle/phaser/numberLabels.ts', () => ({ createNumberLabels: () => ({}) }))
vi.mock('../../src/battle/phaser/painter.ts', () => ({ createPainter: () => ({}) }))
vi.mock('../../src/battle/phaser/shapes.ts', () => ({ bakeShapes: () => {} }))

const finishLoading = () => {
  const done = loader.done!
  loader.done = null
  done()
}

beforeEach(() => {
  art.missing = []
  art.queued = []
  loader.done = null
  loader.starts = 0
})

describe('battle scene art', () => {
  test('is ready once every file has arrived', () => {
    const scene = new BattleScene()
    expect(scene.artState).toBe('loading')

    scene.create()

    expect(scene.artState).toBe('ready')
    expect(scene.painters).not.toBeNull()
    expect(loader.starts).toBe(0)
  })

  test('asks once more for only the files that failed', () => {
    const scene = new BattleScene()
    art.missing = ['stage/foes.png']

    scene.create()

    expect(scene.artState).toBe('loading')
    expect(scene.painters).toBeNull()
    expect(art.queued).toEqual([['stage/foes.png']])
    expect(loader.starts).toBe(1)

    art.missing = []
    finishLoading()

    expect(scene.artState).toBe('ready')
    expect(scene.painters).not.toBeNull()
  })

  test('gives up when the second try fails too', () => {
    const scene = new BattleScene()
    art.missing = ['stage/foes.png']
    scene.create()

    finishLoading()

    expect(scene.artState).toBe('failed')
    expect(scene.painters).toBeNull()
    expect(loader.starts).toBe(1)
  })
})
