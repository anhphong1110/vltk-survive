import type { BattleRenderer } from '../shell/battleRenderer.ts'
import type { GameShell } from '../shell/gameShell.ts'
import { mountDebugSandbox } from './mountDebugSandbox.tsx'
import { SandboxController } from './sandboxController.ts'

export function mountDevHandle(parent: HTMLElement, shell: GameShell, renderer: BattleRenderer): () => void {
  const sandbox = new SandboxController(shell, renderer)
  const dispose = mountDebugSandbox(parent, shell, renderer, sandbox)
  Object.assign(globalThis, { __voNhan: { shell, renderer, sandbox } })
  return () => {
    Reflect.deleteProperty(globalThis, '__voNhan')
    dispose()
  }
}
