import { describe, expect, test, vi } from 'vitest'
import { HO_PHU } from '../../src/data/relics'
import { STAGE } from '../../src/data/stage'
import { applyEvent, createProgress, type Progress } from '../../src/rules/milestones'
import { freshRun } from '../../src/scenes/freshRun'
import { damageEnemy } from '../../src/sim/combat'
import { createBattle, finishWave, type Run } from '../../src/sim/run'
import { stepBattle } from '../../src/sim/runEvents'
import type { ButtonSpec } from '../../src/view/menu'
import { IDLE, run as advance } from '../sim/setup'
import { layoutScene } from './layoutScene'

const shown = vi.hoisted(() => ({ buttons: [] as ButtonSpec[] }))

vi.mock('../../src/scenes/freshRun', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/scenes/freshRun')>()
  return { freshRun: vi.fn(actual.freshRun) }
})

vi.mock('phaser', () => ({ Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown' } } }))
vi.mock('../../src/audio/engine', () => ({ audio: { playTrack: () => {}, play: () => {} } }))
vi.mock('../../src/view/menu', () => ({ createMenu: () => ({ show: (buttons: ButtonSpec[]) => (shown.buttons = buttons) }) }))
vi.mock('../../src/view/sprites', () => ({ bakeHero: () => {} }))

interface Screen {
  init(data: object): void
  create(): void
}

function open(screen: object, data: object, progress: Progress) {
  const { parts } = layoutScene({ progress })
  const scene = { start: vi.fn(), restart: vi.fn() }
  const opened = Object.assign(screen, parts, { scene }) as unknown as Screen
  opened.init(data)
  opened.create()
  const press = (id: string) => shown.buttons.find((button) => button.id === id)!.onPress()
  return { scene, press }
}

const startedRun = ({ start }: { start: ReturnType<typeof vi.fn> }) => (start.mock.lastCall![1] as { run: Run }).run

function beatStageBoss(run: Run, history: Progress) {
  const atBoss = { ...run, wave: STAGE.lastWave }
  const world = createBattle(atBoss)
  for (const enemy of [...world.enemies]) damageEnemy(world, enemy, enemy.hp, false)
  const progress = stepBattle(atBoss, world, IDLE).reduce((saved, event) => applyEvent(saved, event).progress, history)
  return { end: finishWave(atBoss, world), progress }
}

function alliesAfterOpening(run: Run): number {
  const world = createBattle(run)
  world.spawnBudget = Number.NEGATIVE_INFINITY
  advance(world, HO_PHU.first + 1)
  return world.allies.length
}

describe('bảo vật chỉ có trong ván nhặt được', () => {
  test('nhặt ở trùm rồi Chơi lại: lịch sử còn, sức mạnh mất, nhặt lại được', async () => {
    const { Select } = await import('../../src/scenes/Select')
    const { Result } = await import('../../src/scenes/Result')

    const select = open(new Select(), { mode: 'chinhTong' }, createProgress())
    select.press('truongCo')
    const first = beatStageBoss(startedRun(select.scene), createProgress())
    expect(first.end).toMatchObject({ phase: 'stageEnd', relics: ['hoPhuHacLam'] })
    expect(alliesAfterOpening(first.end)).toBe(HO_PHU.count)

    const result = open(new Result(), { run: first.end }, first.progress)
    result.press('again')

    expect(freshRun).toHaveBeenLastCalledWith('truongCo', 'chinhTong')
    const again = startedRun(result.scene)
    expect(first.progress.relics).toEqual(['hoPhuHacLam'])
    expect(again).toMatchObject({ wave: 1, gold: 0, relics: [] })
    expect(alliesAfterOpening(again)).toBe(0)

    const second = beatStageBoss(again, first.progress)
    expect(second.end).toMatchObject({ gold: first.end.gold, relics: ['hoPhuHacLam'] })
    expect(second.progress.relics).toEqual(['hoPhuHacLam'])
  })

  test('trang chọn nhân vật không cho mang bảo vật đã sưu tập vào trận', async () => {
    const { Select } = await import('../../src/scenes/Select')

    const select = open(new Select(), { mode: 'chinhTong' }, { ...createProgress(), relics: ['hoPhuHacLam'] })

    expect(shown.buttons.map((button) => button.id)).toEqual(['truongCo', 'back'])
    select.press('truongCo')
    expect(freshRun).toHaveBeenLastCalledWith('truongCo', 'chinhTong')
    expect(startedRun(select.scene).relics).toEqual([])
  })
})
