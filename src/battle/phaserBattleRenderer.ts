import { groupsForWave } from '../art/artGroups.ts'
import { heroArt } from '../art/figures/heroArt.ts'
import type { SectId } from '../contracts/skills.ts'
import type { WorldSnapshot } from '../contracts/snapshot.ts'
import type { BattleRenderer, HeroBuild, MotionSettings } from '../shell/battleRenderer.ts'
import { PerfMonitor } from '../shell/perfMonitor.ts'
import { createBattleFrameBudget } from './battleFrameBudget.ts'
import { createDamageNumbers, type NumberSettings } from './draw/damageNumbers.ts'
import { drawFields, hostileFieldBounds } from './draw/fields.ts'
import { drawFigures } from './draw/figures.ts'
import { createFoeSightings } from './draw/foeSightings.ts'
import { drawGround } from './draw/ground.ts'
import { createHeroAnimator } from './draw/heroAnimator.ts'
import { createHeroFall } from './draw/heroFall.ts'
import { interpolate } from './draw/interpolate.ts'
import { LienKetPairs } from './draw/lienKetPairs.ts'
import { drawPickups } from './draw/pickups.ts'
import { drawProjectiles } from './draw/projectiles.ts'
import { drawStatusMarks } from './draw/statusMarks.ts'
import { createTelegraphPainter } from './draw/telegraphs.ts'
import { isCalm } from './effects/calm.ts'
import { paintBattleClip } from './effects/clips.ts'
import { effectsOf } from './effects/combatEffects.ts'
import { createEffectPlayer } from './effects/effectPlayer.ts'
import { asEffects } from './effects/effectTypes.ts'
import { bleedClips, burnClips, createFlameRoom } from './effects/gearEffects.ts'
import { drawFrostTrail, drawHeroAuras } from './effects/heroAuras.ts'
import { drawSkillEntities } from './effects/skillEntities.ts'
import { createSkillMemory } from './effects/skillMemory.ts'
import { createShake } from './geometry/shake.ts'
import { StageCamera } from './geometry/stageCamera.ts'
import type { BattleLayers } from './layers.ts'
import { createPhaserHost, type HostOptions, type PhaserHost } from './phaser/host.ts'

const NO_BUILD: HeroBuild = {
  activeSkills: [],
  buffSkills: [],
  gear: { legendaryEffectIds: [], weaponElement: null },
  manualIds: [],
}

export function createPhaserBattleRenderer(
  canvas: HTMLCanvasElement,
  options?: HostOptions,
): BattleRenderer & { readonly camera: StageCamera; readonly host: PhaserHost } {
  const camera = new StageCamera()
  const host = createPhaserHost(canvas, camera, options)
  const perf = new PerfMonitor()
  let preparedSect: SectId = 'huyenLoi'
  let hero = heroArt(preparedSect)
  let heroAnimator = createHeroAnimator()
  const heroFall = createHeroFall()
  const drawTelegraphs = createTelegraphPainter()
  const budget = createBattleFrameBudget()
  const sightings = createFoeSightings()
  const numbers = createDamageNumbers(sightings)
  let numberSettings: NumberSettings | undefined
  let battle: Readonly<WorldSnapshot> | null = null
  let lienKetPairs = new LienKetPairs()
  let effects = createEffectPlayer()
  let shake = createShake()
  const shakeOffset = { x: 0, y: 0 }
  let memory = createSkillMemory(sightings)
  let build = NO_BUILD
  let graphicsQuality: MotionSettings['graphicsQuality'] = 'medium'
  let reducedMotion = false
  let reduceFlash = false
  let screenShake = true
  let flameRoom = createFlameRoom()

  const enterBattle = (world: Readonly<WorldSnapshot>) => {
    if (world === battle) return
    battle = world
    hero = heroArt(preparedSect)
    heroAnimator = createHeroAnimator()
    lienKetPairs = new LienKetPairs()
    effects = createEffectPlayer()
    shake = createShake()
    sightings.clear()
    memory = createSkillMemory(sightings)
    build = NO_BUILD
    flameRoom = createFlameRoom()
    budget.restart()
    numbers.clear()
  }

  const shakeAt = (nowMs: number) => {
    if (screenShake && !reducedMotion) return shake.offset(nowMs, shakeOffset)
    shakeOffset.x = shakeOffset.y = 0
    return shakeOffset
  }

  const drawBattle = (layers: BattleLayers, world: Readonly<WorldSnapshot>, alpha: number, nowMs: number) => {
    const battleMs = world.elapsedSeconds * 1000
    const lowQuality = graphicsQuality === 'low'
    const lean = lowQuality || budget.lean
    const calm = isCalm({ reducedMotion, graphicsQuality })
    drawGround(layers, world, world.elapsedSeconds, lean, camera.stageView, host.art)
    const warnings = [...drawTelegraphs(layers, world.telegraphs), ...hostileFieldBounds(world)]
    const drawn = drawSkillEntities(layers, {
      world,
      build,
      memory,
      alpha,
      seconds: world.elapsedSeconds,
      warnings,
      calm,
      reduceFlash,
      play: (played) => effects.add(played, nowMs),
    })
    drawFields(layers, world, drawn)
    drawPickups(layers, world.pickups, battleMs)
    const fall = heroFall(world.hero, nowMs, reducedMotion)
    const pose = heroAnimator.update(world.hero, battleMs, hero.strideSuPerCycle)
    drawFigures(layers, world, { art: hero, pose }, alpha, battleMs, host.art, fall)
    drawProjectiles(layers, world, alpha, battleMs, drawn)
    effects.add(asEffects(bleedClips(world, memory.bleeding, calm)), nowMs)
    if (fall === 0) {
      const auraFrame = { alpha, warnings, lean, calm, reduceFlash, nowMs: battleMs, buffScales: memory.buffScales }
      drawFrostTrail(layers, world, build, memory.trail, auraFrame)
      drawHeroAuras(layers, world, build.buffSkills, auraFrame)
    }
    effects.draw(layers, {
      nowMs, alpha, world, warnings, lean, lowGraphics: lowQuality, reducedMotion, reduceFlash, heroFalling: fall > 0,
    })
    const flames = burnClips(world, build, {
      alpha, slots: flameRoom(effects.spare, nowMs), calm: calm || budget.lean, stacks: memory.burnStacks,
    })
    for (const flame of flames) paintBattleClip(layers, flame, nowMs / 1000, warnings, reduceFlash)
    perf.recordEffectLoad(lean, effects.size + flames.length, flames.length)
    drawStatusMarks(layers, world, alpha, lienKetPairs)
    host.numbers?.show(numbers.at(nowMs, numberSettings))
  }

  return {
    perf,
    camera,
    host,
    get artState() {
      return host.artState
    },
    get zoneArtFailed() {
      return host.zoneArtFailed
    },
    prepareWave(wave, sect) {
      preparedSect = sect
      const { now, next } = groupsForWave(wave, sect)
      host.art.want(now, next)
    },
    prepareSect(sect) {
      host.art.wantAlso([`sect:${sect}`])
    },
    prepareAhead(wave) {
      host.art.wantAlso(groupsForWave(wave, preparedSect).next)
    },
    applyMotionSettings(settings) {
      numberSettings = settings
      graphicsQuality = settings.graphicsQuality
      reducedMotion = settings.reducedMotion ?? false
      reduceFlash = settings.reduceFlash ?? false
      screenShake = settings.screenShake
    },
    showEvent(event, world, heroBuild, nowMs, quality) {
      enterBattle(world)
      build = heroBuild
      const context = { world, build, quality, reducedMotion, memory }
      effects.add(effectsOf(event, context), nowMs)
      shake.add(event, nowMs)
      numbers.add(event, world, nowMs)
    },
    render({ world, interpolation }, nowMs) {
      budget.record(nowMs, world.elapsedSeconds)
      enterBattle(world)
      sightings.note(world)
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
