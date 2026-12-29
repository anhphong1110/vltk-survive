import { describe, expect, test } from 'vitest'
import {
  SAVE_KEYS,
  type GearDefId,
  type GearInstance,
  type SectId,
  type ShopOffer,
  type StorageAdapter,
} from '../../src/contracts/index.ts'
import { createSaveStore, MemoryStorageAdapter } from '../../src/save/index.ts'
import { WaveSession } from '../../src/shell/waveSession.ts'
import { AppModel, type AppAction } from '../../src/view-models/app/appModel.ts'
import { GameSaves, SAVE_ERROR_TEXT } from '../../src/view-models/app/gameSaves.ts'
import { markSets, mergeCodex } from '../../src/view-models/app/runRecord.ts'
import { campRun, campState } from './camp.fixtures.ts'
import { gear, inventoryWith } from './inventory.fixtures.ts'
import { runState } from './runState.fixtures.ts'

const THIEN_LOI: readonly GearDefId[] = [
  'gear:thienLoiChuy',
  'gear:thienLoiQuan',
  'gear:thienLoiNgoa',
  'gear:thienLoiPhu',
]

const pieces = (from = 0, to = 4): GearInstance[] =>
  THIEN_LOI.slice(from, to).map((defId, index) => gear(from + index + 1, defId, 'kim'))

function runHolding(worn: readonly GearInstance[], bag: readonly GearInstance[] = [], sectId: SectId = 'huyenLoi') {
  const hero = { ...runState().hero, sectId }
  return campRun(campState({ ...inventoryWith(worn, bag), hero }))
}

function savesOn(storage: StorageAdapter = new MemoryStorageAdapter()) {
  const store = createSaveStore(storage)
  return { saves: new GameSaves(store), marks: () => store.load('codex').data.sets }
}

function storageRefusing(refused: string): MemoryStorageAdapter {
  const storage = new MemoryStorageAdapter()
  const write = storage.setItem.bind(storage)
  storage.setItem = (key, value) => {
    if (key === refused) throw new Error('SecurityError')
    write(key, value)
  }
  return storage
}

describe('set marks', () => {
  test('gather pieces across runs without marking anyone as wearing them', () => {
    const first = markSets(undefined, runHolding([], pieces(0, 2)))
    const second = markSets(first, runHolding(pieces(2, 4)))

    expect([...second.foundPieces].sort()).toEqual([...THIEN_LOI].sort())
    expect(second.firstWornBy).toEqual({})
  })

  test('keep the first hero who wore the whole set', () => {
    const toYen = markSets(undefined, runHolding(pieces(), [], 'lietHoa'))
    const truongCo = markSets(toYen, runHolding(pieces(), [], 'huyenLoi'))

    expect(truongCo.firstWornBy).toEqual({ thienLoi: 'lietHoa' })
  })

  test('survive selling a piece', () => {
    const { saves, marks } = savesOn()
    saves.recordSets(runHolding(pieces()))
    saves.recordSets(runHolding([], pieces(0, 1)))

    expect(marks()?.foundPieces).toHaveLength(4)
    expect(marks()?.firstWornBy).toEqual({ thienLoi: 'huyenLoi' })
  })

  test('are written only when they change', () => {
    const storage = new MemoryStorageAdapter()
    const writes: string[] = []
    const write = storage.setItem.bind(storage)
    storage.setItem = (key, value) => {
      writes.push(key)
      write(key, value)
    }
    const { saves } = savesOn(storage)
    saves.recordSets(runHolding([]))
    expect(writes).toEqual([])

    saves.recordSets(runHolding(pieces(0, 2)))
    saves.recordSets(runHolding(pieces(0, 2)))
    expect(writes).toEqual([SAVE_KEYS.codex])
  })

  test('stay in the codex when the finished run is recorded', () => {
    const run = runHolding([])
    const sets = { foundPieces: THIEN_LOI, firstWornBy: { thienLoi: 'lietHoa' } } as const
    const codex = { hostiles: [], gear: [], skills: [], events: [], sets }

    expect(mergeCodex(codex, run).sets).toEqual(sets)
  })
})

function appBuying(storage = new MemoryStorageAdapter()) {
  const offer: ShopOffer = { kind: 'gear', gear: gear(9, THIEN_LOI[3]!, 'kim'), price: 1, sold: false }
  createSaveStore(storage).save(
    'runInProgress',
    campState({
      ...inventoryWith([], pieces(0, 3)),
      nextGearInstanceId: 10,
      shop: { offers: [offer], rerollCount: 0 },
    }),
  )
  const model = new AppModel({
    session: new WaveSession(),
    store: createSaveStore(storage),
    touch: false,
    nextSeed: () => 11,
    applyAutoAim: () => {},
  })
  const send = (...actions: AppAction[]) => {
    for (const action of actions) model.dispatch(action)
    return model.view({ autoAim: true, fps: 60, drawCalls: 0 })
  }
  send({ type: 'continue' })
  return { send, marks: () => createSaveStore(storage).load('codex').data.sets }
}

describe('set marks during a run', () => {
  test('stay when the run is abandoned right after the last piece', () => {
    const app = appBuying()
    app.send({ type: 'buyOffer', index: 0 })
    const vm = app.send({ type: 'toTitle' }, { type: 'confirm' })

    expect(vm.screen).toBe('title')
    expect(app.marks()?.foundPieces).toHaveLength(4)
  })

  test('report a blocked codex write and keep the run playable', () => {
    const app = appBuying(storageRefusing(SAVE_KEYS.codex))
    const vm = app.send({ type: 'buyOffer', index: 0 })

    expect(vm.error).toBe(SAVE_ERROR_TEXT)
    expect(vm.screen).toBe('run')
  })

  test('stay reported after a later run save and are written on retry', () => {
    const storage = new MemoryStorageAdapter()
    const app = appBuying(storage)
    const write = storage.setItem.bind(storage)
    let codexBlocked = true
    storage.setItem = (key, value) => {
      if (codexBlocked && key === SAVE_KEYS.codex) throw new Error('SecurityError')
      write(key, value)
    }
    app.send({ type: 'buyOffer', index: 0 })
    const later = app.send({ type: 'openInventory' }, { type: 'equipGear', instanceId: 9 }, { type: 'back' })
    const savedRun = createSaveStore(storage).load('runInProgress').data

    expect(Object.values(savedRun!.equipped)).toContain(9)
    expect(later.error).toBe(SAVE_ERROR_TEXT)

    codexBlocked = false
    const retried = app.send({ type: 'retrySave' })

    expect(app.marks()?.foundPieces).toHaveLength(4)
    expect(retried.error).toBeNull()
  })

  test('leave a failed run save reported', () => {
    const storage = new MemoryStorageAdapter()
    const app = appBuying(storage)
    const write = storage.setItem.bind(storage)
    storage.setItem = (key, value) => {
      if (key === SAVE_KEYS.runInProgress) throw new Error('SecurityError')
      write(key, value)
    }
    const vm = app.send({ type: 'buyOffer', index: 0 })

    expect(app.marks()?.foundPieces).toHaveLength(4)
    expect(vm.error).toBe(SAVE_ERROR_TEXT)
  })
})
