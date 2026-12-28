import type { WorldSnapshot } from '../contracts/snapshot.ts'
import type { BattleRenderer } from '../shell/battleRenderer.ts'
import { PerfMonitor } from '../shell/perfMonitor.ts'
import { drawFields } from './draw/fields.ts'
import { drawFigures } from './draw/figures.ts'
import { drawGround } from './draw/ground.ts'
import { createHeroAnimator } from './draw/heroAnimator.ts'
import { interpolate } from './draw/interpolate.ts'
import { LienKetPairs } from './draw/lienKetPairs.ts'
import { drawPickups } from './draw/pickups.ts'
import { drawProjectiles } from './draw/projectiles.ts'
import { drawStatusMarks } from './draw/statusMarks.ts'
import { drawTelegraphs } from './draw/telegraphs.ts'
import { StageCamera } from './geometry/stageCamera.ts'
import type { BattleLayers } from './layers.ts'
import { createPhaserHost, type PhaserHost } from './phaser/host.ts'

export function createPhaserBattleRenderer(
  canvas: HTMLCanvasElement,
  onArtError: () => void,
): BattleRenderer & { readonly camera: StageCamera; readonly host: PhaserHost } {
  const camera = new StageCamera()
  const host = createPhaserHost(canvas, camera, onArtError)
  const perf = new PerfMonitor()
  const heroAnimator = createHeroAnimator()
  let battle: Readonly<WorldSnapshot> | null = null
  let lienKetPairs = new LienKetPairs()
  let lean = false

  const drawBattle = (layers: BattleLayers, world: Readonly<WorldSnapshot>, alpha: number) => {
    if (world !== battle) {
      battle = world
      lienKetPairs = new LienKetPairs()
    }
    const battleMs = world.elapsedSeconds * 1000
    drawGround(layers, world, world.elapsedSeconds, lean, camera.stageView)
    drawFields(layers, world, battleMs)
    drawTelegraphs(layers, world.telegraphs)
    drawPickups(layers, world.pickups, battleMs)
    drawFigures(layers, world, heroAnimator.update(world.hero, battleMs), alpha, battleMs)
    drawProjectiles(layers, world, alpha, battleMs)
    drawStatusMarks(layers, world, alpha, lienKetPairs)
  }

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
        interpolate(hero.previousX, hero.x, interpolation),
        interpolate(hero.previousZ, hero.z, interpolation),
      )
      if (host.layers) drawBattle(host.layers, world, interpolation)
      host.step(nowMs)
      perf.recordFrame(nowMs, 0, 0, host.visibleImages)
    },
    dispose() {
      host.dispose()
    },
  }
}
