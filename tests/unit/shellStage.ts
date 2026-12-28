import { vi } from 'vitest'
import type { AudioPort } from '../../src/audio/types.ts'
import type { SimInput } from '../../src/contracts/index.ts'
import { MemoryStorageAdapter, createSaveStore } from '../../src/save/index.ts'
import { GameShell, type ArtStatus } from '../../src/shell/gameShell.ts'
import type { AppVm } from '../../src/view-models/app/appModel.ts'
import { createHeadlessRenderer } from './headlessRenderer.ts'

export function createShell(store = createSaveStore(new MemoryStorageAdapter()), audio?: AudioPort) {
  let pending: ((nowMs: number) => void) | null = null
  let latest: Readonly<AppVm> | null = null
  const dashes: boolean[] = []
  let dashQueued = false
  let active = true
  const controls = {
    autoAim: true,
    applyAutoAim: () => {},
    sample(input: SimInput) {
      input.dash = dashQueued
      dashes.push(dashQueued)
    },
    consumeActions: () => {
      dashQueued = false
    },
    setActive: (next: boolean) => {
      active = next
    },
    dispose: vi.fn(),
  }
  let updates = 0
  let art: ArtStatus | undefined
  const ui = {
    update: (vm: Readonly<AppVm>, status: ArtStatus) => {
      latest = vm
      art = status
      updates += 1
    },
    dispose: vi.fn(),
  }
  const cancel = vi.fn()
  const engine = createHeadlessRenderer()
  const shell = new GameShell({
    engine,
    controls,
    ui,
    store,
    audio,
    touch: false,
    nextSeed: () => 7,
    scheduler: {
      request: (frame) => {
        pending = frame
        return 1
      },
      cancel,
    },
  })
  shell.start()
  return {
    shell,
    engine,
    controls,
    ui,
    cancel,
    dashes,
    frame: (nowMs: number) => pending?.(nowMs),
    pressDash: () => (dashQueued = true),
    tick: () => shell.session.sim.snapshot.tick,
    active: () => active,
    vm: () => latest!,
    art: () => art!,
    updates: () => updates,
  }
}

export function startStage(shell: GameShell): void {
  shell.dispatch({ type: 'newRun' })
  shell.dispatch({ type: 'chooseSect', sectId: 'huyenLoi' })
}
