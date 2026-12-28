import type { SimEvent } from '../../src/contracts/simEvents.ts'
import type { ArtState, BattleRenderer } from '../../src/shell/battleRenderer.ts'
import { PerfMonitor } from '../../src/shell/perfMonitor.ts'

export interface HeadlessRenderer extends BattleRenderer {
  readonly events: SimEvent[]
  artState: ArtState
  drawCalls: number
  frames: number
}

export function createHeadlessRenderer(): HeadlessRenderer {
  const perf = new PerfMonitor()
  const events: SimEvent[] = []
  return {
    perf,
    events,
    artState: 'ready',
    drawCalls: 0,
    frames: 0,
    applyMotionSettings() {},
    showEvent(event) {
      events.push(event)
    },
    render(_snapshot, nowMs) {
      this.frames += 1
      perf.recordFrame(nowMs, this.drawCalls, 0, 0)
    },
    dispose() {},
  }
}
