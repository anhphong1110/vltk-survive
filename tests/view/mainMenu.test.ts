import { describe, expect, test, vi } from 'vitest'
import { createProgress } from '../../src/rules/milestones'
import type { ButtonSpec } from '../../src/view/menu'
import { layoutScene } from './layoutScene'

const shown = vi.hoisted(() => ({ buttons: [] as ButtonSpec[] }))

vi.mock('phaser', () => ({ Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown' } } }))
vi.mock('../../src/audio/engine', () => ({ audio: { playTrack: () => {}, play: () => {} } }))
vi.mock('../../src/view/menu', () => ({ createMenu: () => ({ show: (buttons: ButtonSpec[]) => (shown.buttons = buttons) }) }))

describe('menu chính', () => {
  test('hai chế độ chưa làm hiện mờ với lời hẹn', async () => {
    const { Menu } = await import('../../src/scenes/Menu')
    const scene = Object.assign(new Menu(), layoutScene({ progress: createProgress() }).parts) as unknown as { create(): void }
    scene.create()
    expect(shown.buttons.filter((button) => button.enabled !== false).map((button) => button.id)).toEqual([
      'chinhTong',
      'training',
      'milestones',
      'collection',
      'settings',
    ])
    expect(shown.buttons.filter((button) => button.enabled === false).map(({ id, detail }) => [id, detail])).toEqual([
      ['dungHop', 'Có ở chặng sau'],
      ['loanVo', 'Có ở chặng sau'],
    ])
  })
})
