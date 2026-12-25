import { characterById } from '../data/characters'
import { GEAR_SETS } from '../data/gearSets'
import { GEAR_SLOTS } from '../data/types'
import { setCounts } from '../rules/gearSets'
import type { RunEvent } from '../rules/milestones'
import { loadoutOf } from './loadout'
import { FINAL_WAVE, type Run } from './run'
import { bossRelic, stepWorld, type Input, type World } from './world'

export function stepBattle(run: Run, world: World, input: Input): RunEvent[] {
  const wasFighting = world.status === 'fighting'
  stepWorld(world, input)
  return wasFighting ? waveEndEvents(run, world) : []
}

export function restEvents(run: Run): RunEvent[] {
  if (run.training) return []
  return [{ type: 'ranked', level: Math.max(...loadoutOf(run).skills.map((skill) => skill.level)) }]
}

export function gearEvents(before: Run, after: Run | null): RunEvent[] {
  if (!after || after.training) return []
  const bought = GEAR_SLOTS.flatMap((slot) => {
    const id = after.worn[slot]
    return id && id !== before.worn[slot] ? [id] : []
  })
  return [...bought.map((gearId) => ({ type: 'gearFound' as const, gearId })), ...completedSets(after, bought)]
}

function completedSets({ worn, characterId }: Run, bought: string[]): RunEvent[] {
  const counts = setCounts(worn)
  return GEAR_SETS.filter(
    ({ id, pieceIds }) => counts[id] === pieceIds.length && bought.some((gearId) => pieceIds.includes(gearId)),
  ).map(({ id }) => ({ type: 'setCompleted', setId: id, characterId: characterById(characterId).id }))
}

function waveEndEvents({ mode, characterId }: Run, world: World): RunEvent[] {
  const { status, wave } = world
  if (status === 'fighting') return []
  const events: RunEvent[] = [{ type: 'kills', count: world.kills }]
  if (status === 'dead') return events
  events.push({ type: 'waveCleared', wave, mode })
  const relic = bossRelic(world)
  if (relic) {
    events.push({ type: 'bossKilled', hpRatio: world.clearedHpRatio })
    events.push({ type: 'relicFound', relicId: relic.id })
  }
  if (wave >= FINAL_WAVE) events.push({ type: 'won', characterId, mode })
  return events
}
