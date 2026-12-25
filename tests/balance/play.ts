import type { ModeId } from '../../src/data/types'
import { createBattle, finishWave, nextWave, startRun, type Run } from '../../src/sim/run'
import { STEP, stepWorld, type Input, type World } from '../../src/sim/world'
import { rest, steer } from './bot'

export const WAVE_TIME_LIMIT = 180
const DECISION_STEPS = 6

export interface Outcome {
  run: Run
  reached: number
  longestWave: number
  waveSeconds: number[]
  clearedFirstWave: boolean
}

export function playRun(characterId: string, mode: ModeId, seed: number): Outcome {
  let run = startRun(characterId, mode, seed)
  const waveSeconds: number[] = []
  while (run.phase === 'battle') {
    const world = createBattle(run)
    fight(world)
    waveSeconds.push(world.time)
    run = finishWave(run, world)
    if (run.phase === 'rest') run = nextWave(rest(run))
    if (world.status === 'fighting') break
  }
  return { run, reached: run.wave, waveSeconds, longestWave: Math.max(...waveSeconds), clearedFirstWave: run.wave > 1 }
}

function fight(world: World): void {
  let input: Input = { x: 0, y: 0, dash: false, aim: null, buffs: [false, false] }
  for (let step = 0; world.status === 'fighting' && world.time <= WAVE_TIME_LIMIT + STEP; step++) {
    if (step % DECISION_STEPS === 0) input = steer(world)
    else input = { ...input, dash: false }
    stepWorld(world, input)
  }
}
