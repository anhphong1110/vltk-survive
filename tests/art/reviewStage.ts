import { EFFECT_ITEMS } from '../../review/src/catalog.ts'
import { createEffectScene } from '../../review/src/effectScene.ts'
import { effectsOf } from '../../src/battle/effects/combatEffects.ts'
import type { BattleEffect, EffectContext } from '../../src/battle/effects/effectTypes.ts'
import { drawSkillEntities } from '../../src/battle/effects/skillEntities.ts'
import { createSkillMemory } from '../../src/battle/effects/skillMemory.ts'
import type { SimEvent } from '../../src/contracts/simEvents.ts'
import { ENTITY_FLAGS } from '../../src/contracts/snapshot.ts'
import { recordLayers } from '../battle/recorder.ts'
import { clipsOf } from '../battle/huyenLoiStage.ts'

const HALF_A_MINUTE = 30 * 60

export interface Struck {
  uid: number
  x: number
  z: number
}

export interface Watched {
  events: { event: SimEvent; clips: ReturnType<typeof clipsOf> }[]
  clips: ReturnType<typeof clipsOf>
  sprites: { key: string; x: number; y: number }[]
  burning: number
  bleeding: number
  shield: number
}

export function watch(id: string): Watched[] {
  const scene = createEffectScene(EFFECT_ITEMS.find((item) => item.id === id)!.play)
  const memory = createSkillMemory()
  const contextNow = (): EffectContext =>
    ({ world: scene.sim.snapshot, build: scene.build, quality: 'medium', reducedMotion: false, memory })

  return Array.from({ length: HALF_A_MINUTE }, () => {
    const events: Watched['events'] = []
    scene.advance(1 / 60, (event) =>
      events.push({ event: { ...event }, clips: clipsOf(effectsOf(event, contextNow())) }))
    const world = scene.sim.snapshot
    memory.foes.note(world)
    const record = recordLayers()
    const played: BattleEffect[] = []
    drawSkillEntities(record.layers, {
      world,
      build: scene.build,
      memory,
      alpha: 1,
      seconds: world.elapsedSeconds,
      warnings: [],
      calm: false,
      reduceFlash: false,
      play: (effects) => played.push(...effects),
    })
    const flagged = (flag: number) => world.enemies.flags.slice(0, world.enemies.count)
      .filter((flags) => (flags & flag) !== 0).length
    return {
      events,
      clips: [...events.flatMap(({ clips }) => clips), ...clipsOf(played)],
      sprites: (['playerFields', 'air', 'airUnderWarnings', 'projectiles'] as const)
        .flatMap((layer) => record.drawn(layer))
        .flatMap((item) => (item.kind === 'sprite' ? [{ key: item.key, x: item.x, y: item.y }] : [])),
      burning: flagged(ENTITY_FLAGS.burning),
      bleeding: flagged(ENTITY_FLAGS.bleeding),
      shield: world.hero.shield,
    }
  })
}

export function casts(frames: readonly Watched[], skillId: string): Watched[][] {
  const starts = frames.flatMap(({ events }, index) =>
    events.some(({ event }) =>
      event.type === 'skillPhaseStarted' && event.phase === 'active' && event.skillId === skillId)
      ? [index]
      : [])
  return starts.map((start, cast) => frames.slice(start, starts[cast + 1] ?? frames.length))
}

export function damageIn(frames: readonly Watched[], skillId: string): Struck[] {
  return frames.flatMap(({ events }) => events.flatMap(({ event }) =>
    event.type === 'enemyDamaged' && event.skillId === skillId
      ? [{ uid: event.enemyUid, x: event.x, z: event.z }]
      : []))
}

export function mostOften(values: readonly (string | number)[]): number {
  const counts = new Map<string | number, number>()
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1)
  return Math.max(0, ...counts.values())
}

export const sheetClips = (frames: readonly Watched[], sheet: string) =>
  frames.flatMap(({ clips }) => clips.filter(({ book }) => book.key === `${sheet}.webp`))
