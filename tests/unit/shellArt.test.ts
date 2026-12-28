import { describe, expect, test } from 'vitest'
import { FIXED_DT_SECONDS } from '../../src/contracts/index.ts'
import { SandboxRunFactory } from '../../src/debug/sandboxRun.ts'
import { MemoryStorageAdapter, createSaveStore } from '../../src/save/index.ts'
import { createIdleInput } from '../../src/sim/fixture.ts'
import { createGameContent } from '../../src/sim/index.ts'
import { createShell, startStage } from './shellStage.ts'

const STEP_MS = FIXED_DT_SECONDS * 1000

const runAt = (wave: number) => new SandboxRunFactory(createGameContent()).create('huyenLoi', wave)

const savedAt = (wave: number) => {
  const store = createSaveStore(new MemoryStorageAdapter())
  store.save('runInProgress', runAt(wave).checkpoint())
  return store
}

const askedOf = ({ engine }: ReturnType<typeof createShell>) => engine.prepared.map(({ wave }) => wave)

const fightUntilTheBreak = ({ shell, frame }: ReturnType<typeof createShell>) => {
  shell.session.clearWave()
  for (let nowMs = 0; shell.session.phase === 'fighting'; nowMs += STEP_MS) frame(nowMs)
}

describe('GameShell fetching the art of a wave', () => {
  test('asks from the menu for the first wave when there is no saved run', () => {
    const stage = createShell()

    expect(askedOf(stage)).toEqual([1])
    expect(stage.engine.ahead).toEqual([])
  })

  test('asks from the menu for the wave of the saved run', () => {
    const stage = createShell(savedAt(24))

    expect(askedOf(stage)).toEqual([24])
    expect(stage.engine.ahead).toEqual([])
  })

  test('asks from the menu once, however often the menu changes', () => {
    const stage = createShell()

    stage.shell.dispatch({ type: 'openSettings' })
    stage.shell.dispatch({ type: 'back' })

    expect(askedOf(stage)).toEqual([1])
  })

  test('asks again for the saved wave on coming back to the menu', () => {
    const stage = createShell(savedAt(24))

    stage.shell.dispatch({ type: 'continue' })
    stage.shell.dispatch({ type: 'toTitle' })
    stage.shell.dispatch({ type: 'confirm' })

    expect(askedOf(stage)).toEqual([24, 24, 24])
  })

  test('asks for the saved wave before its first battle frame', () => {
    const stage = createShell(savedAt(24))
    stage.frame(0)
    stage.frame(STEP_MS)
    const framesInMenus = stage.engine.frames

    stage.shell.dispatch({ type: 'continue' })

    expect(stage.engine.prepared.at(-1)).toEqual({ wave: 24, framesBefore: framesInMenus })
  })

  test('asks once as each run starts and once at each new wave', () => {
    const stage = createShell()
    const { shell, frame } = stage
    startStage(shell)
    frame(0)
    frame(STEP_MS)
    shell.dispatch({ type: 'togglePause' })
    expect(askedOf(stage)).toEqual([1, 1])

    shell.loadRun(runAt(7))
    fightUntilTheBreak(stage)
    shell.session.run.autoResolveJourney()
    shell.session.startNextWave()
    shell.refresh()

    expect(askedOf(stage)).toEqual([1, 1, 7, 8])
  })

  test('asks again for a new run on the same wave', () => {
    const stage = createShell()
    startStage(stage.shell)
    stage.shell.loadRun(runAt(1))

    expect(askedOf(stage)).toEqual([1, 1, 1])
  })

  test('does not ask for the coming zones while the fight goes on', () => {
    const stage = createShell()
    const { shell, frame, engine } = stage
    shell.loadRun(runAt(7))
    for (let index = 0; index < 120; index += 1) frame(index * STEP_MS)
    shell.dispatch({ type: 'togglePause' })
    shell.dispatch({ type: 'back' })
    shell.refresh()

    expect(shell.session.phase).toBe('fighting')
    expect(engine.ahead).toEqual([])
  })

  test('asks for the coming zones once the wave is cleared, and only once', () => {
    const stage = createShell()
    const { shell, engine } = stage
    shell.loadRun(runAt(7))

    fightUntilTheBreak(stage)
    expect(engine.ahead).toEqual([7])

    shell.refresh()
    shell.dispatch({ type: 'openInventory' })
    shell.dispatch({ type: 'back' })
    expect(engine.ahead).toEqual([7])
  })

  test('asks only for the zone of the wave a resumed run stands in', () => {
    const stage = createShell(savedAt(24))
    stage.shell.dispatch({ type: 'continue' })

    fightUntilTheBreak(stage)

    expect([...new Set(askedOf(stage))]).toEqual([24])
    expect(stage.engine.ahead).toEqual([24])
  })

  test('asks for the coming zones at once when a run is resumed in its break', () => {
    const run = runAt(7)
    run.sim.forceClearWave()
    while (run.phase === 'combat') run.step(createIdleInput(), () => {})
    const store = createSaveStore(new MemoryStorageAdapter())
    store.save('runInProgress', run.checkpoint())
    const stage = createShell(store)

    stage.shell.dispatch({ type: 'continue' })

    expect(stage.shell.session.phase).toBe('intermission')
    expect(stage.engine.ahead).toEqual([7])
  })

  test('tells the UI when the art of a scene cannot load', () => {
    const { shell, engine, frame, tick, art } = createShell()
    startStage(shell)
    frame(0)
    engine.zoneArtFailed = true
    frame(STEP_MS)

    expect(art()).toEqual({ state: 'ready', inBattle: true, zoneArtFailed: true })
    frame(STEP_MS * 2)
    expect(tick()).toBeGreaterThan(0)
  })
})
