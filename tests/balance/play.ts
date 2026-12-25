import { STAGE } from '../../src/data/stage'
import { createBattle, finishWave, nextWave, startRun, type Run } from '../../src/sim/run'
import { stepBattle } from '../../src/sim/runEvents'
import { STEP, type Input, type World } from '../../src/sim/world'
import type { ModeId } from '../../src/data/types'
import { rest, steer, type Lane } from './bot'

const WAVE_TIME_LIMIT = 180
const DECISION_STEPS = 6

export interface Outcome {
  run: Run
  reached: number
  passed: boolean
  levelsAfterFirstWave: number
  readyForBoss: boolean
  bossSeconds: number | null
}

export function playRun(characterId: string, mode: ModeId, seed: number, lane: Lane): Outcome {
  let run = startRun(characterId, mode, seed)
  let levelsAfterFirstWave = 0
  let readyForBoss = false
  let bossSeconds: number | null = null
  while (run.phase === 'battle') {
    const boss = run.wave === STAGE.lastWave
    if (boss) readyForBoss = hasBuffAndLaneSkill(run, lane)
    const world = createBattle(run)
    fight(run, world)
    if (world.status === 'fighting') break
    if (boss && world.status !== 'dead') bossSeconds = world.time
    run = finishWave(run, world)
    if (run.phase !== 'rest') continue
    run = rest(run, lane)
    if (run.wave === 1) levelsAfterFirstWave = Object.values(run.learned).reduce((sum, level) => sum + level, 0)
    run = nextWave(run)
  }
  const passed = run.phase === 'stageEnd'
  return { run, reached: run.wave, passed, levelsAfterFirstWave, readyForBoss, bossSeconds }
}

function hasBuffAndLaneSkill(run: Run, lane: Lane): boolean {
  return Boolean(run.learned.sharedBuff && run.learned[lane === 'a' ? 'skillA' : 'skillB'])
}

function fight(run: Run, world: World): void {
  let input: Input = { x: 0, y: 0, dash: false, aim: null, buffs: [false, false] }
  for (let step = 0; world.status === 'fighting' && world.time <= WAVE_TIME_LIMIT + STEP; step++) {
    if (step % DECISION_STEPS === 0) input = steer(world)
    else input = { ...input, dash: false }
    stepBattle(run, world, input)
  }
}
