import { beforeEach, describe, expect, test, vi } from 'vitest'
import { BattleScene } from '../../src/battle/phaser/battleScene.ts'

const art = vi.hoisted(() => ({ missing: [] as string[], queued: [] as string[][], prepared: [] as string[] }))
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
  prepareGroup: (_: unknown, group: string) => art.prepared.push(group),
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
  art.prepared = []
  loader.done = null
  loader.starts = 0
})

const sceneOfRun = () => {
  const scene = new BattleScene()
  scene.art.want(['common', 'sect:lietHoa'])
  return scene
}

describe('battle scene art', () => {
  test('is ready once the common art and the played hero have arrived', () => {
    const scene = sceneOfRun()
    expect(scene.artState).toBe('loading')

    scene.create()

    expect(scene.painters).not.toBeNull()
    expect(scene.artState).toBe('loading')
    expect(loader.starts).toBe(1)

    finishLoading()

    expect(scene.artState).toBe('ready')
    expect(art.prepared).toEqual(['sect:lietHoa'])
  })

  test('fails when the played hero cannot load', () => {
    const scene = sceneOfRun()
    scene.create()

    art.missing = ['heroes/toYen/aim-0.webp']
    finishLoading()
    finishLoading()

    expect(scene.artState).toBe('failed')
    expect(scene.zoneArtFailed).toBe(false)
  })

  test('asks once more for only the files that failed', () => {
    const scene = sceneOfRun()
    art.missing = ['stage/foes.png']

    scene.create()

    expect(scene.artState).toBe('loading')
    expect(scene.painters).toBeNull()
    expect(art.queued).toEqual([['stage/foes.png']])
    expect(loader.starts).toBe(1)

    art.missing = []
    finishLoading()
    finishLoading()

    expect(scene.artState).toBe('ready')
    expect(scene.painters).not.toBeNull()
  })

  test('gives up when the second try fails too', () => {
    const scene = sceneOfRun()
    art.missing = ['stage/foes.png']
    scene.create()

    finishLoading()

    expect(scene.artState).toBe('failed')
    expect(scene.painters).toBeNull()
    expect(loader.starts).toBe(1)
  })
})
