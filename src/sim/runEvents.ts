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
