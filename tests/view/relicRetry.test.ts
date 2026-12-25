import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { HO_PHU, RELICS } from '../../src/data/relics'
import { createSession, type Session } from '../../src/save/session'
import { createStore } from '../../src/save/store'
import { damageEnemy, damageHero } from '../../src/sim/combat'
import { FINAL_WAVE, chooseManual, createBattle, finishWave, nextWave, startRun, type Run } from '../../src/sim/run'
import { stepBattle } from '../../src/sim/runEvents'
import type { ButtonSpec } from '../../src/view/menu'
import { inShop } from '../sim/runs'
import { IDLE, run as advance } from '../sim/setup'
import { layoutScene } from './layoutScene'

const shown = vi.hoisted(() => ({ buttons: [] as ButtonSpec[] }))

vi.mock('phaser', () => ({ Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown' } } }))
vi.mock('../../src/audio/engine', () => ({ audio: { playTrack: () => {}, play: () => {} } }))
vi.mock('../../src/view/menu', () => ({ createMenu: () => ({ show: (buttons: ButtonSpec[]) => (shown.buttons = buttons) }) }))
vi.mock('../../src/view/sprites', () => ({ bakeHero: () => {} }))

const SEED = 7
const EVERY_RELIC = RELICS.map((relic) => relic.id)

interface Screen {
  init(data: object): void
  create(): void
}

function memoryStorage() {
  const items = new Map<string, string>()
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  }
}

const newSession = (storage = memoryStorage()) => createSession(createStore(storage))

function open(screen: object, data: object, session: Session) {
  const { parts, shapes } = layoutScene(session)
  const scene = { key: 'Scene', start: vi.fn(), restart: vi.fn(), stop: vi.fn() }
  const opened = Object.assign(screen, parts, { scene }) as unknown as Screen
  opened.init(data)
  opened.create()
  const press = (id: string) => shown.buttons.find((button) => button.id === id)!.onPress()
  const text = () => shapes.filter((shape) => shape.active).map((shape) => shape.content).join('\n')
  return { scene, press, text }
}

const startedRun = ({ start }: { start: ReturnType<typeof vi.fn> }) => (start.mock.lastCall![1] as { run: Run }).run

function fight(run: Run, session: Session, fate: 'win' | 'die' = 'win'): Run {
  const world = createBattle(run)
  if (fate === 'die') damageHero(world, 1_000_000, null)
  else if (world.enemies.length === 0) world.time = 1000
  else for (const enemy of [...world.enemies]) damageEnemy(world, enemy, enemy.hp, false)
  for (const event of stepBattle(run, world, IDLE)) session.record(event)
  return finishWave(run, world)
}

function climb(start: Run, session: Session, through: number): Run {
  let current = start
  for (;;) {
    current = fight(current, session)
    if (current.phase !== 'rest' || current.wave >= through) return current
    const chosen = current.manualOffer.length > 0 ? chooseManual(current, current.manualOffer[0])! : current
    current = nextWave(chosen)
  }
}

function alliesAfterOpening(run: Run): number {
  const world = createBattle(run)
  world.spawnBudget = Number.NEGATIVE_INFINITY
  advance(world, HO_PHU.first + 1)
  return world.allies.length
}

async function fromMenu(session: Session) {
  const { Select } = await import('../../src/scenes/Select')
  const select = open(new Select(), { mode: 'chinhTong' }, session)
  select.press('truongCo')
  return startedRun(select.scene)
}

async function playAgain(end: Run, session: Session) {
  const { Result } = await import('../../src/scenes/Result')
  const result = open(new Result(), { run: end }, session)
  const text = result.text()
  result.press('again')
  return { again: startedRun(result.scene), text }
}

describe('sức mạnh chỉ sống trong ván, lịch sử thì ở lại', () => {
  beforeEach(() => void vi.spyOn(Date, 'now').mockReturnValue(SEED))
  afterEach(() => void vi.restoreAllMocks())

  const clean = () => startRun('truongCo', 'chinhTong', SEED)

  test('thắng màn 20: lịch sử tải lại đủ, chơi lại sạch tinh và nhặt lại được', async () => {
    const storage = memoryStorage()
    const session = newSession(storage)
    const end = climb(await fromMenu(session), session, FINAL_WAVE)

    expect(end).toMatchObject({ phase: 'won', wave: FINAL_WAVE, relics: EVERY_RELIC, shop: null })
    const reloaded = createStore(storage).load()
    expect(reloaded).toEqual({ progress: session.progress, warning: null })
    expect(reloaded.progress).toMatchObject({
      relics: EVERY_RELIC,
      bestWave: { chinhTong: FINAL_WAVE },
      wins: { truongCo: ['chinhTong'] },
    })

    const later = newSession(storage)
    const { again, text } = await playAgain(end, later)
    expect(text).toContain('Võ nhân bất bại!')
    expect(text).toContain(`Đã phá đảo cả ${FINAL_WAVE} màn`)
    expect(text).toContain('Mặt Nạ Vô Diện')
    expect(again).toEqual(clean())
    expect(alliesAfterOpening(again)).toBe(0)
    expect(climb(again, later, 5)).toMatchObject({ phase: 'rest', relics: ['hoPhuHacLam'] })
    expect(later.progress.relics).toEqual(EVERY_RELIC)
  })

  test('thua giữa chừng: kết quả ghi đúng màn, chơi lại sạch', async () => {
    const session = newSession()
    const rest = climb(await fromMenu(session), session, 10)
    expect(alliesAfterOpening(rest)).toBe(HO_PHU.count)
    const lost = fight(nextWave(rest), session, 'die')

    const { again, text } = await playAgain(lost, session)
    expect(text).toContain(`Gục ngã ở màn 11/${FINAL_WAVE}`)
    expect(again).toEqual(clean())
    expect(session.progress).toMatchObject({ relics: EVERY_RELIC.slice(0, 2), bestWave: { chinhTong: 10 }, wins: {} })
  })

  test('bỏ lượt giữa chừng rồi vào lại: không còn gì ngoài lịch sử', async () => {
    const { RunMenu } = await import('../../src/scenes/RunMenu')
    const session = newSession()
    const rest = climb(await fromMenu(session), session, 15)
    const menu = open(new RunMenu(), { from: 'Shop', run: rest }, session)
    menu.press('menu')
    menu.press('leave')

    expect(menu.scene.start).toHaveBeenCalledWith('Menu')
    expect(await fromMenu(session)).toEqual(clean())
    expect(session.progress.relics).toEqual(EVERY_RELIC.slice(0, 3))
  })

  test('trang chọn nhân vật không cho mang bảo vật đã sưu tập vào trận', async () => {
    const session = newSession()
    session.record({ type: 'relicFound', relicId: 'hoPhuHacLam' })

    const started = await fromMenu(session)

    expect(shown.buttons.map((button) => button.id)).toEqual(['truongCo', 'back'])
    expect(started.relics).toEqual([])
  })

  test('tiêu đề Cửa Hàng và Võ Công đếm trên 20 màn', async () => {
    const session = newSession()
    const { Shop } = await import('../../src/scenes/Shop')
    const { Arts } = await import('../../src/scenes/Arts')
    const run = { ...inShop(), wave: 12 }

    expect(open(new Shop(), { run }, session).text()).toContain(`sau màn 12/${FINAL_WAVE}`)
    expect(open(new Arts(), { run }, session).text()).toContain(`sau màn 12/${FINAL_WAVE}`)
  })
})
