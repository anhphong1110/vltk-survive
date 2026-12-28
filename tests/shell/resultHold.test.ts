import { describe, expect, test } from 'vitest'
import { createSimulatedGear, createGameContent } from '../../src/sim/index.ts'
import { Run } from '../../src/sim/run.ts'
import { createSaveStore, MemoryStorageAdapter } from '../../src/save/index.ts'
import { SandboxController } from '../../src/debug/sandboxController.ts'
import type { AppAction } from '../../src/view-models/app/appModel.ts'
import { createHeadlessShell, FRAME_MS } from '../unit/qa.shell.ts'

const DEATH_FRAME_LIMIT = 7200

function battle({ reducedMotion = false } = {}) {
  const store = createSaveStore(new MemoryStorageAdapter())
  const headless = createHeadlessShell({ store, sample: () => {} })
  const { shell, vm, frame } = headless
  if (reducedMotion) shell.dispatch({ type: 'changeSettings', patch: { reducedMotion: true } })
  shell.dispatch({ type: 'newRun' })
  shell.dispatch({ type: 'chooseSect', sectId: 'huyenLoi' })
  const fall = () => {
    const { hero } = shell.session.sim.snapshot
    for (let count = 0; count < DEATH_FRAME_LIMIT && shell.session.phase !== 'defeat'; count++) {
      hero.hp = Math.min(hero.hp, 1)
      frame()
    }
    expect(shell.session.phase).toBe('defeat')
  }
  const wait = (ms: number) => {
    for (let left = ms; left > 0; left -= FRAME_MS) frame(Math.min(left, FRAME_MS))
  }
  return { ...headless, store, fall, wait, shown: () => vm().result !== null }
}

describe('the result screen after a fall in battle', () => {
  test('waits 700 ms for the hero to fall', () => {
    const { vm, fall, wait, shown } = battle()

    fall()

    expect(vm()).toMatchObject({ screen: 'results', result: null, hud: null })
    wait(690)
    expect(shown()).toBe(false)
    wait(20)
    expect(vm().result?.victory).toBe(false)
  })

  test('saves the finished run without waiting', () => {
    const { store, fall } = battle()
    expect(store.load('runInProgress').status).toBe('loaded')

    fall()

    expect(store.load('runInProgress').status).toBe('empty')
    expect(store.load('history').data.runs).toHaveLength(1)
  })

  test.each<AppAction>([
    { type: 'restart' },
    { type: 'toTitle' },
    { type: 'back' },
    { type: 'openCodex' },
    { type: 'openHistory' },
    { type: 'togglePause' },
  ])('takes no $type from a key or pad while the screen is not up', (action) => {
    const { shell, vm, fall, wait, shown } = battle()
    fall()
    const serial = shell.model.runSerial

    shell.dispatch(action)

    expect(shell.model.runSerial).toBe(serial)
    expect(vm()).toMatchObject({ screen: 'results', overlay: null, confirm: null })
    wait(710)
    expect(shown()).toBe(true)
  })

  test('still mutes from a key while the hero falls', () => {
    const { shell, fall, shown } = battle()
    fall()

    shell.dispatch({ type: 'toggleMute' })

    expect(shell.model.settings.muted).toBe(true)
    expect(shown()).toBe(false)
  })

  test('takes actions again once the screen is up', () => {
    const { shell, vm, fall, wait } = battle()
    fall()
    wait(710)

    shell.dispatch({ type: 'restart' })

    expect(vm().screen).toBe('run')
  })

  test('stays hidden when something else refreshes the screen', () => {
    const { shell, fall, shown } = battle()
    fall()

    shell.refresh()

    expect(shown()).toBe(false)
  })

  test('shows at once with reduced motion', () => {
    const { fall, shown } = battle({ reducedMotion: true })

    fall()

    expect(shown()).toBe(true)
  })

  test('shows at once on a win', () => {
    const { shell, engine, vm, wait } = battle()
    const sandbox = new SandboxController(shell, engine)
    sandbox.jumpToWave(30)
    sandbox.clearWave()

    wait(3 * FRAME_MS)

    expect(vm().result?.victory).toBe(true)
  })

  test('does not wait when a finished run is loaded', () => {
    const { shell, vm, shown } = battle()
    const content = createGameContent()
    const run = new Run({ seed: 1, content, loadout: createSimulatedGear(content) })
    run.phase = 'gameOver'

    shell.loadRun(run)

    expect(vm().screen).toBe('results')
    expect(shown()).toBe(true)
  })

  test('drops the wait when another run is loaded over it', () => {
    const { shell, vm, fall } = battle()
    fall()
    const content = createGameContent()

    shell.loadRun(new Run({ seed: 1, content, loadout: createSimulatedGear(content) }))
    shell.dispatch({ type: 'pause' })

    expect(vm().overlay).toBe('pause')
  })
})
