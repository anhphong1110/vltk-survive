import type { Point } from '../../art/point.ts'
import type { WorldSnapshot } from '../../contracts/snapshot.ts'
import { toStage, type GroundPoint } from '../../shell/groundProjection.ts'
import { slotOfEnemy } from '../draw/enemySlots.ts'
import { interpolate } from '../draw/interpolate.ts'
import type { Bounds } from '../geometry/telegraphShape.ts'
import type { BattleLayers } from '../layers.ts'
import { paintBattleClip, type Clip } from './clips.ts'
import { drawCue } from './cueLooks.ts'
import { CALM_LIFE_MS, type BattleEffect, type CueLook } from './effectTypes.ts'
import { isSheetClip } from './sheetClips.ts'

const MAX_EFFECTS = 140

export interface EffectPlayer {
  readonly size: number
  readonly spare: number
  add(effects: readonly BattleEffect[], nowMs: number): void
  draw(
    layers: BattleLayers,
    frame: {
      nowMs: number
      alpha: number
      world: Readonly<WorldSnapshot>
      warnings: readonly Bounds[]
      lean: boolean
      lowGraphics: boolean
      reducedMotion: boolean
      reduceFlash: boolean
      heroFalling?: boolean
    },
  ): void
}

type Frame = Parameters<EffectPlayer['draw']>[1]

interface Playing {
  effect: BattleEffect
  startMs: number
  lastFeet?: Point
}

const isExtra = ({ effect }: Playing) => effect.kind === 'clip' && effect.clip.extra === true

const DANGER_LOOKS: ReadonlySet<CueLook> = new Set(['swap', 'heroHit'])

const warnsOfDanger = ({ effect }: Playing) => effect.kind === 'cue' && DANGER_LOOKS.has(effect.look)

const channelOf = (effect: BattleEffect) => (effect.kind === 'clip' ? effect.clip.channel : undefined)

function latestPerChannel(playing: Playing[]): Playing[] {
  const latest = new Map(playing.flatMap((item) => {
    const channel = channelOf(item.effect)
    return channel === undefined ? [] : [[channel, item] as const]
  }))
  return playing.filter((item) => {
    const channel = channelOf(item.effect)
    return channel === undefined || latest.get(channel) === item
  })
}

function withinCap(playing: Playing[]): Playing[] {
  if (playing.length <= MAX_EFFECTS) return playing
  const spare = new Set(playing.filter(isExtra).slice(0, playing.length - MAX_EFFECTS))
  const kept = playing.filter((item) => !spare.has(item))
  const passing = kept.filter((item) => channelOf(item.effect) === undefined)
  const dangerLast = [...passing.filter((item) => !warnsOfDanger(item)), ...passing.filter(warnsOfDanger)]
  const evicted = new Set(dangerLast.slice(0, Math.max(0, kept.length - MAX_EFFECTS)))
  return kept.filter((item) => !evicted.has(item))
}

function calmed(effect: BattleEffect): BattleEffect | null {
  if (effect.kind === 'cue') return { ...effect, lifeMs: Math.min(effect.lifeMs, CALM_LIFE_MS) }
  if (effect.clip.delay) return null
  const life = Math.min(effect.clip.life, CALM_LIFE_MS / 1000)
  const clip = { ...effect.clip, life, glow: 0 }
  const settled = isSheetClip(clip) ? { ...clip, still: true } : clip
  return { kind: 'clip', clip: settled }
}

const lifeMsOf = (effect: BattleEffect) =>
  effect.kind === 'cue' ? effect.lifeMs : ((effect.clip.delay ?? 0) + effect.clip.life) * 1000

const isHeld = (effect: BattleEffect) => effect.kind === 'clip' && effect.clip.holds !== undefined

const settles = (effect: BattleEffect, { reducedMotion, lowGraphics }: Frame) =>
  reducedMotion || (lowGraphics && isHeld(effect))

const released = (effect: BattleEffect, { world }: Frame) =>
  effect.kind === 'clip' && effect.clip.holds?.(world) === false

function enemyOnGround(uid: number, { world, alpha }: Frame): GroundPoint | undefined {
  const index = slotOfEnemy(world, uid)
  if (index < 0) return undefined
  const { enemies } = world
  return {
    x: interpolate(enemies.previousX[index]!, enemies.x[index]!, alpha),
    z: interpolate(enemies.previousZ[index]!, enemies.z[index]!, alpha),
  }
}

function followedCenter({ area, followUid }: Extract<BattleEffect, { kind: 'cue' }>, frame: Frame) {
  return (followUid === undefined ? undefined : enemyOnGround(followUid, frame)) ?? area
}

function feetOf(follow: true | number, frame: Frame): Point | undefined {
  const { world: { hero }, alpha } = frame
  const ground = follow === true
    ? { x: interpolate(hero.previousX, hero.x, alpha), z: interpolate(hero.previousZ, hero.z, alpha) }
    : enemyOnGround(follow, frame)
  return ground && toStage(ground.x, ground.z)
}

function onStage(item: Playing, clip: Clip, frame: Frame): Clip | null {
  const { follow } = clip
  if (follow === undefined || follow === false) return clip
  item.lastFeet = feetOf(follow, frame) ?? item.lastFeet ?? clip.fallback
  const feet = item.lastFeet
  return feet ? { ...clip, at: { x: feet.x + clip.at.x, y: feet.y + clip.at.y } } : null
}

function paint(layers: BattleLayers, item: Playing, effect: BattleEffect, elapsedMs: number, frame: Frame): void {
  const { warnings, lean, reducedMotion, reduceFlash } = frame
  if (effect.kind === 'cue') {
    const center = followedCenter(effect, frame)
    drawCue(layers.groundEffects, effect, elapsedMs / effect.lifeMs, center, lean || reducedMotion, reducedMotion)
    return
  }
  const age = elapsedMs / 1000 - (effect.clip.delay ?? 0)
  if (frame.heroFalling && effect.clip.follow === true) return
  const clip = onStage(item, effect.clip, frame)
  if (clip) paintBattleClip(layers, clip, age, warnings, reduceFlash)
}

export function createEffectPlayer(): EffectPlayer {
  let playing: Playing[] = []
  return {
    get size() {
      return playing.length
    },
    get spare() {
      return MAX_EFFECTS - playing.length
    },
    add(effects, nowMs) {
      const added = effects.map((effect) => ({ effect, startMs: nowMs }))
      playing = withinCap(latestPerChannel([...playing, ...added]))
    },
    draw(layers, frame) {
      playing = playing.flatMap((item) => {
        const effect = settles(item.effect, frame) ? calmed(item.effect) : item.effect
        if (!effect || (frame.lean && isExtra(item)) || released(effect, frame)) return []
        const elapsedMs = frame.nowMs - item.startMs
        if (elapsedMs >= lifeMsOf(effect)) return []
        paint(layers, item, effect, elapsedMs, frame)
        return [item]
      })
    },
  }
}
