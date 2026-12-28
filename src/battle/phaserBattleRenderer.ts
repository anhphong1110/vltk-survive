import type { BattleRenderer } from '../shell/battleRenderer.ts'
import { PerfMonitor } from '../shell/perfMonitor.ts'
import { drawGround } from './draw/ground.ts'
import { StageCamera } from './geometry/stageCamera.ts'
import { createPhaserHost, type PhaserHost } from './phaser/host.ts'

export function createPhaserBattleRenderer(
  canvas: HTMLCanvasElement,
  onArtError: () => void,
): BattleRenderer & { readonly camera: StageCamera; readonly host: PhaserHost } {
  const camera = new StageCamera()
  const host = createPhaserHost(canvas, camera, onArtError)
  const perf = new PerfMonitor()
  let lean = false

  return {
    perf,
    camera,
    host,
    applyMotionSettings({ graphicsQuality }) {
      lean = graphicsQuality === 'low'
    },
    showEvent() {},
    render({ world, interpolation }, nowMs) {
      const { hero } = world
      camera.follow(
        hero.previousX + (hero.x - hero.previousX) * interpolation,
        hero.previousZ + (hero.z - hero.previousZ) * interpolation,
      )
      if (host.layers) drawGround(host.layers, world, world.elapsedSeconds, lean, camera.stageView)
      host.step(nowMs, camera)
      perf.recordFrame(nowMs, 0, 0, host.visibleImages)
    },
    dispose() {
      host.dispose()
    },
  }
}
