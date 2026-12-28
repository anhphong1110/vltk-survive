import type { WorldSnapshot } from '../contracts/snapshot.ts'
import type { BattleRenderer, HeroBuild } from '../shell/battleRenderer.ts'
import { PerfMonitor } from '../shell/perfMonitor.ts'
import { createBattleFrameBudget } from './battleFrameBudget.ts'
import { drawFields } from './draw/fields.ts'
import { drawFigures } from './draw/figures.ts'
import { drawGround } from './draw/ground.ts'
import { createHeroAnimator } from './draw/heroAnimator.ts'
import { createHeroFall } from './draw/heroFall.ts'
import { interpolate } from './draw/interpolate.ts'
import { LienKetPairs } from './draw/lienKetPairs.ts'
import { drawPickups } from './draw/pickups.ts'
import { drawProjectiles } from './draw/projectiles.ts'
import { drawStatusMarks } from './draw/statusMarks.ts'
import { createTelegraphPainter } from './draw/telegraphs.ts'
import { effectsOf } from './effects/combatEffects.ts'
import { createEffectPlayer } from './effects/effectPlayer.ts'
import { drawHeroAuras } from './effects/heroAuras.ts'
import { createShake } from './geometry/shake.ts'
import { StageCamera } from './geometry/stageCamera.ts'
import type { BattleLayers } from './layers.ts'
import { createPhaserHost, type PhaserHost } from './phaser/host.ts'

export function createPhaserBattleRenderer(
  canvas: HTMLCanvasElement,
): BattleRenderer & { readonly camera: StageCamera; readonly host: PhaserHost } {
  const camera = new StageCamera()
  const host = createPhaserHost(canvas, camera)
  const perf = new PerfMonitor()
  const heroAnimator = createHeroAnimator()
  const heroFall = createHeroFall()
  const drawTelegraphs = createTelegraphPainter()
  const budget = createBattleFrameBudget()
  let battle: Readonly<WorldSnapshot> | null = null
  let lienKetPairs = new LienKetPairs()
  let effects = createEffectPlayer()
  let shake = createShake()
  const shakeOffset = { x: 0, y: 0 }
  let chain = { tick: -1, x: 0, z: 0 }
  let buffSkills: HeroBuild['buffSkills'] = []
  let lowQuality = false
  let reducedMotion = false
  let reduceFlash = false
  let screenShake = true

  const enterBattle = (world: Readonly<WorldSnapshot>) => {
    if (world === battle) return
    battle = world
    lienKetPairs = new LienKetPairs()
    effects = createEffectPlayer()
    shake = createShake()
    chain = { tick: -1, x: 0, z: 0 }
    budget.restart()
  }

  const shakeAt = (nowMs: number) => {
    if (screenShake && !reducedMotion) return shake.offset(nowMs, shakeOffset)
    shakeOffset.x = shakeOffset.y = 0
    return shakeOffset
  }

  const drawBattle = (layers: BattleLayers, world: Readonly<WorldSnapshot>, alpha: number, nowMs: number) => {
    const battleMs = world.elapsedSeconds * 1000
    const lean = lowQuality || budget.lean
    drawGround(layers, world, world.elapsedSeconds, lean, camera.stageView)
    drawFields(layers, world, battleMs)
    const warnings = drawTelegraphs(layers, world.telegraphs)
    drawPickups(layers, world.pickups, battleMs)
    const fall = heroFall(world.hero, nowMs, reducedMotion)
    drawFigures(layers, world, heroAnimator.update(world.hero, battleMs), alpha, battleMs, fall)
    drawProjectiles(layers, world, alpha, battleMs)
    const effectFrame = { alpha, warnings, lean, reducedMotion, reduceFlash }
    if (fall === 0) drawHeroAuras(layers, world, buffSkills, { ...effectFrame, nowMs: battleMs })
    effects.draw(layers, { ...effectFrame, nowMs, world })
    drawStatusMarks(layers, world, alpha, lienKetPairs)
  }

  return {
    perf,
    camera,
    host,
    get artState() {
      return host.artState
    },
    applyMotionSettings(settings) {
      lowQuality = settings.graphicsQuality === 'low'
      reducedMotion = settings.reducedMotion ?? false
      reduceFlash = settings.reduceFlash ?? false
      screenShake = settings.screenShake
    },
    showEvent(event, world, build, nowMs, quality) {
      enterBattle(world)
      buffSkills = build.buffSkills
      const context = { world, build, quality, reducedMotion, chain }
      effects.add(effectsOf(event, context), nowMs)
      shake.add(event, nowMs)
    },
    render({ world, interpolation }, nowMs) {
      budget.record(nowMs, world.elapsedSeconds)
      enterBattle(world)
      const { hero } = world
      camera.follow(
        interpolate(hero.previousX, hero.x, interpolation),
        interpolate(hero.previousZ, hero.z, interpolation),
      )
      if (host.layers) drawBattle(host.layers, world, interpolation, nowMs)
      host.step(nowMs, shakeAt(nowMs))
      perf.recordFrame(nowMs, host.drawCalls, 0, host.visibleImages)
    },
    dispose() {
      host.dispose()
    },
  }
}
