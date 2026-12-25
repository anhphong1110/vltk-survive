import { beforeEach, describe, expect, test, vi } from 'vitest'
import { startRun } from '../../src/sim/run'
import { STEP, type World } from '../../src/sim/world'

vi.mock('phaser', () => ({ Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown', RESUME: 'resume' } } }))
vi.mock('../../src/audio/engine', () => ({ audio: { playTrack: () => {}, play: () => {}, hold: () => {} } }))
vi.mock('../../src/view/battleView', () => ({ createBattleView: () => ({ step: () => {}, draw: () => {} }) }))
vi.mock('../../src/view/display', () => ({ applyDisplay: () => {} }))
vi.mock('../../src/scenes/sessionOf', () => ({ sessionOf: () => ({ record: () => [], progress: {} }) }))

type Listener = (event: object) => void

const listeners: Record<string, Listener> = {}
const listen = (type: string, listener: Listener) => (listeners[type] = listener)

beforeEach(() => {
  vi.stubGlobal('window', { addEventListener: listen })
  vi.stubGlobal('document', { addEventListener: listen, hidden: false })
  vi.stubGlobal('MouseEvent', class {})
})

async function openBattle(wave = 1) {
  const { Battle } = await import('../../src/scenes/Battle')
  const canvas = { addEventListener: listen, getBoundingClientRect: () => ({ x: 0, y: 0, width: 640, height: 360 }) }
  const parts = {
    game: { canvas, loop: { rawDelta: 16 } },
    input: { activePointer: {}, setDefaultCursor: () => {} },
    events: { on: () => {}, once: () => {}, off: () => {} },
    scene: { key: 'Battle', start: vi.fn(), pause: () => {}, launch: () => {} },
  }
  const scene = Object.assign(new Battle(), parts)
  scene.init({ run: { ...startRun('truongCo', 'chinhTong', 1), wave } })
  scene.create()
  const world = (scene as unknown as { world: World }).world
  const tick = (milliseconds = STEP * 1000) => scene.update(0, milliseconds)
  return { parts, world, tick }
}

describe('cảnh trận', () => {
  test('con trỏ đứng yên, nhân vật chạy qua: hướng ngắm theo vị trí mới', async () => {
    const { world, tick } = await openBattle()
    Object.assign(world.hero, { x: 100, y: 270 })
    listeners.pointermove({ clientX: 200, clientY: 180 })
    tick()
    expect(world.hero.aim.dir.x).toBeCloseTo(1)

    Object.assign(world.hero, { x: 300, y: 270 })
    tick()

    expect(world.hero.aim.dir.x).toBeCloseTo(-1)
  })

  test.each([
    ['cleared', 'Arts', 1],
    ['cleared', 'Manuals', 2],
    ['dead', 'Result', 1],
  ] as const)('rời trận (%s) sang %s thì báo là trang mở từ trận', async (status, page, wave) => {
    const { parts, world, tick } = await openBattle(wave)
    world.status = status
    tick(2000)

    listeners.mousedown({ button: 0, clientX: 0, clientY: 0 })

    expect(parts.scene.start).toHaveBeenCalledWith(page, expect.objectContaining({ fromBattle: true }))
  })
})
