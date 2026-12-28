import type { WorldSnapshot } from '../contracts/snapshot.ts'
import type { BattleRenderer, HeroBuild } from '../shell/battleRenderer.ts'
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
import { effectsOf } from './effects/combatEffects.ts'
import { createEffectPlayer } from './effects/effectPlayer.ts'
import { drawHeroAuras } from './effects/heroAuras.ts'
import { createFrameBudget } from './frameBudget.ts'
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
  const budget = createFrameBudget()
  let battle: Readonly<WorldSnapshot> | null = null
  let lienKetPairs = new LienKetPairs()
  let effects = createEffectPlayer()
  let chain = { tick: -1, x: 0, z: 0 }
  let buffSkills: HeroBuild['buffSkills'] = []
  let lowQuality = false
  let reducedMotion = false
  let lastFrameMs: number | null = null

  const enterBattle = (world: Readonly<WorldSnapshot>) => {
    if (world === battle) return
    battle = world
    lienKetPairs = new LienKetPairs()
    effects = createEffectPlayer()
    chain = { tick: -1, x: 0, z: 0 }
    budget.interrupt(2)
  }

  const drawBattle = (layers: BattleLayers, world: Readonly<WorldSnapshot>, alpha: number) => {
    const battleMs = world.elapsedSeconds * 1000
    const lean = lowQuality || budget.lean
    drawGround(layers, world, world.elapsedSeconds, lean, camera.stageView)
    drawFields(layers, world, battleMs)
    const warnings = drawTelegraphs(layers, world.telegraphs)
    drawPickups(layers, world.pickups, battleMs)
    drawFigures(layers, world, heroAnimator.update(world.hero, battleMs), alpha, battleMs)
    drawProjectiles(layers, world, alpha, battleMs)
    const effectFrame = { nowMs: battleMs, warnings, lean, reducedMotion }
    drawHeroAuras(layers, world, buffSkills, effectFrame)
    effects.draw(layers, { ...effectFrame, world })
    drawStatusMarks(layers, world, alpha, lienKetPairs)
  }

  return {
    perf,
    camera,
    host,
    applyMotionSettings(settings) {
      lowQuality = settings.graphicsQuality === 'low'
      reducedMotion = settings.reducedMotion ?? false
    },
    showEvent(event, world, build, _nowMs, quality) {
      enterBattle(world)
      buffSkills = build.buffSkills
      const context = { world, build, quality, reducedMotion, chain }
      effects.add(effectsOf(event, context), world.elapsedSeconds * 1000)
    },
    render({ world, interpolation }, nowMs) {
      if (lastFrameMs !== null) budget.record(nowMs - lastFrameMs)
      lastFrameMs = nowMs
      enterBattle(world)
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
