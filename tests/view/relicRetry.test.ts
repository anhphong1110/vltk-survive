import { describe, expect, test, vi } from 'vitest'
import { createProgress } from '../../src/rules/milestones'
import { createBattle, finishWave, type Run } from '../../src/sim/run'
import type { ButtonSpec } from '../../src/view/menu'
import { layoutScene } from './layoutScene'

const shown = vi.hoisted(() => ({ buttons: [] as ButtonSpec[] }))

vi.mock('phaser', () => ({ Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown' } } }))
vi.mock('../../src/audio/engine', () => ({ audio: { playTrack: () => {}, play: () => {} } }))
vi.mock('../../src/view/menu', () => ({ createMenu: () => ({ show: (buttons: ButtonSpec[]) => (shown.buttons = buttons) }) }))
vi.mock('../../src/view/sprites', () => ({ bakeHero: () => {} }))

const progress = { ...createProgress(), relics: ['hoPhuHacLam'] }

interface Screen {
  init(data: object): void
  create(): void
}

function open(screen: object, data: object) {
  const { parts } = layoutScene({ progress })
  const scene = { start: vi.fn(), restart: vi.fn() }
  const opened = Object.assign(screen, parts, { scene }) as unknown as Screen
  opened.init(data)
  opened.create()
  const press = (id: string) => shown.buttons.find((button) => button.id === id)!.onPress()
  return { scene, press }
}

describe('bảo vật mang theo', () => {
  test('đi từ trang chọn nhân vật vào trận rồi còn nguyên khi Chơi lại', async () => {
    const { Select } = await import('../../src/scenes/Select')
    const { Result } = await import('../../src/scenes/Result')
    const carried = { relics: ['hoPhuHacLam'], carriedRelic: 'hoPhuHacLam' }

    const first = open(new Select(), { mode: 'chinhTong' })
    first.press('relic-hoPhuHacLam')
    const chosen = open(new Select(), first.scene.restart.mock.calls[0][0])
    chosen.press('truongCo')
    const { run } = chosen.scene.start.mock.calls[0][1] as { run: Run }
    expect(run).toMatchObject(carried)

    const lost = finishWave(run, { ...createBattle(run), status: 'dead' })
    const result = open(new Result(), { run: lost })
    result.press('again')

    expect(result.scene.start).toHaveBeenCalledWith('Battle', { run: expect.objectContaining({ ...carried, wave: 1 }) })
  })
})
