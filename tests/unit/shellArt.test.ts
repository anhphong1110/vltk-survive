import { describe, expect, test } from 'vitest'
import { FIXED_DT_SECONDS } from '../../src/contracts/index.ts'
import type { SectId } from '../../src/contracts/skills.ts'
import { SandboxRunFactory } from '../../src/debug/sandboxRun.ts'
import { MemoryStorageAdapter, createSaveStore, defaultMeta, type SaveStore } from '../../src/save/index.ts'
import { createIdleInput } from '../../src/sim/fixture.ts'
import { createGameContent } from '../../src/sim/index.ts'
import { createShell, startStage } from './shellStage.ts'

const STEP_MS = FIXED_DT_SECONDS * 1000

const runAt = (wave: number, sect: SectId = 'huyenLoi') => new SandboxRunFactory(createGameContent()).create(sect, wave)

const savedAt = (wave: number, sect: SectId = 'huyenLoi') => {
  const store = createSaveStore(new MemoryStorageAdapter())
  store.save('runInProgress', runAt(wave, sect).checkpoint())
  return store
}

const savedInBreakAfter = (wave: number, sect: SectId = 'huyenLoi') => {
  const run = runAt(wave, sect)
  run.sim.forceClearWave()
  while (run.phase === 'combat') run.step(createIdleInput(), () => {})
  const store = createSaveStore(new MemoryStorageAdapter())
  store.save('runInProgress', run.checkpoint())
  return store
}

const unlockFire = (store: SaveStore) => {
  store.save('meta', { ...defaultMeta(), unlockedSects: ['huyenLoi', 'lietHoa'] })
  return store
}

const askedOf = ({ engine }: ReturnType<typeof createShell>) => engine.prepared.map(({ wave }) => wave)

const lastAsked = ({ engine }: ReturnType<typeof createShell>) => {
  const { wave, sect } = engine.prepared.at(-1)!
  return { wave, sect }
}

const openSectSelect = ({ shell }: ReturnType<typeof createShell>) => {
  shell.dispatch({ type: 'newRun' })
  shell.dispatch({ type: 'confirm' })
}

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

    expect(stage.engine.prepared.at(-1)).toEqual({ wave: 24, sect: 'huyenLoi', framesBefore: framesInMenus })
  })

  test('asks once as each run starts and once at each new wave', () => {
    const stage = createShell()
    const { shell, frame } = stage
    startStage(shell)
    frame(0)
    frame(STEP_MS)
    shell.dispatch({ type: 'togglePause' })
    expect(askedOf(stage)).toEqual([1, 1, 1])

    shell.loadRun(runAt(7))
    fightUntilTheBreak(stage)
    shell.session.run.autoResolveJourney()
    shell.session.startNextWave()
    shell.refresh()

    expect(askedOf(stage)).toEqual([1, 1, 1, 7, 8])
  })

  test('asks again for a new run on the same wave', () => {
    const stage = createShell()
    startStage(stage.shell)
    stage.shell.loadRun(runAt(1))

    expect(askedOf(stage)).toEqual([1, 1, 1, 1])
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
    const stage = createShell(savedInBreakAfter(7))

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

describe('GameShell fetching the art of a hero', () => {
  test('asks at the title for Huyền Lôi when there is no saved run', () => {
    expect(lastAsked(createShell())).toEqual({ wave: 1, sect: 'huyenLoi' })
  })

  test('asks at the title for the hero of the saved run', () => {
    expect(lastAsked(createShell(savedAt(24, 'lietHoa')))).toEqual({ wave: 24, sect: 'lietHoa' })
  })

  test('asks at the title for the zone of the coming wave of a run saved between zones', () => {
    const store = savedInBreakAfter(7, 'lietHoa')

    expect(lastAsked(createShell(store))).toEqual({ wave: 8, sect: 'lietHoa' })
  })

  test('asks for the first zone before a new run that replaces a late save', () => {
    const stage = createShell(savedAt(24, 'lietHoa'))

    openSectSelect(stage)

    expect(stage.shell.model.flow.screen).toBe('sectSelect')
    expect(lastAsked(stage)).toEqual({ wave: 1, sect: 'lietHoa' })
    expect(stage.engine.preparedSects).toEqual(['huyenLoi'])
  })

  test('asks on the sect screen for the last hero played, then the other one if unlocked', () => {
    const open = createShell(unlockFire(createSaveStore(new MemoryStorageAdapter())))
    const locked = createShell()

    open.shell.dispatch({ type: 'newRun' })
    locked.shell.dispatch({ type: 'newRun' })

    expect(lastAsked(open)).toEqual({ wave: 1, sect: 'huyenLoi' })
    expect(open.engine.preparedSects).toEqual(['lietHoa'])
    expect(locked.engine.preparedSects).toEqual([])
  })

  test('remembers the hero of the run just left', () => {
    const stage = createShell(unlockFire(createSaveStore(new MemoryStorageAdapter())))
    stage.shell.loadRun(runAt(1, 'lietHoa'))
    stage.shell.dispatch({ type: 'toTitle' })
    stage.shell.dispatch({ type: 'confirm' })

    openSectSelect(stage)

    expect(lastAsked(stage)).toEqual({ wave: 1, sect: 'lietHoa' })
    expect(stage.engine.preparedSects.at(-1)).toBe('huyenLoi')
  })

  test('asks for the new hero before the first frame of a run with the other sect', () => {
    const stage = createShell(unlockFire(createSaveStore(new MemoryStorageAdapter())))
    stage.shell.dispatch({ type: 'newRun' })
    stage.frame(0)
    const framesInMenus = stage.engine.frames

    stage.shell.dispatch({ type: 'chooseSect', sectId: 'lietHoa' })

    expect(stage.engine.prepared.at(-1)).toEqual({ wave: 1, sect: 'lietHoa', framesBefore: framesInMenus })
  })

  test('keeps the battle waiting until the art has arrived', () => {
    const stage = createShell()
    startStage(stage.shell)
    stage.engine.artState = 'loading'

    stage.frame(0)
    stage.frame(STEP_MS * 10)

    expect(stage.tick()).toBe(0)
  })
})
