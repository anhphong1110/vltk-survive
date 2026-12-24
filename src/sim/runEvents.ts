import { waveDef } from '../data/waves'
import type { RunEvent } from '../rules/milestones'
import { FINAL_WAVE, type Run } from './run'
import { stepWorld, type Input, type World } from './world'

export function stepBattle(run: Run, world: World, input: Input): RunEvent[] {
  const wasFighting = world.status === 'fighting'
  stepWorld(world, input)
  return wasFighting ? waveEndEvents(run, world) : []
}

export function mergeEvents(after: Run, a: number, b: number): RunEvent[] {
  return [{ type: 'merged', level: after.skills[Math.min(a, b)].level }]
}

export function purchaseEvents(before: Run, after: Run): RunEvent[] {
  const merged = after.skills.find((skill, slot) => before.skills[slot] && skill.level > before.skills[slot].level)
  return merged ? [{ type: 'merged', level: merged.level }] : []
}

function waveEndEvents({ mode, characterId }: Run, world: World): RunEvent[] {
  const { status, wave } = world
  if (status === 'fighting') return []
  const events: RunEvent[] = [{ type: 'kills', count: world.kills }]
  if (status === 'dead') return events
  events.push({ type: 'waveCleared', wave, mode })
  if (waveDef(wave).boss) events.push({ type: 'bossKilled', hpRatio: world.clearedHpRatio })
  if (wave >= FINAL_WAVE) events.push({ type: 'won', characterId, mode })
  return events
}
