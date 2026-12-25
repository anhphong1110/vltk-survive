import { GEAR_SETS, type GearSet } from '../../src/data/gearSets'
import type { Element, ModeId } from '../../src/data/types'
import { FINAL_WAVE, waveDef } from '../../src/data/waves'
import { setCounts } from '../../src/rules/gearSets'
import { createBattle, finishWave, nextWave, startRun, type Run } from '../../src/sim/run'
import { stepBattle } from '../../src/sim/runEvents'
import { STEP, type Input, type World } from '../../src/sim/world'
import { rest, steer, type Lane } from './bot'

const WAVE_TIME_LIMIT = 180
const DECISION_STEPS = 6
const OPENING_BOSS = 5

export type SetId = GearSet['id']

export interface Outcome {
  run: Run
  reached: number
  passed: boolean
  levelsAfterFirstWave: number
  readyForBoss: boolean
  bossSeconds: Partial<Record<number, number>>
  ultimateWave: number | null
  setPeak: Record<SetId, number>
  fullSetWave: Partial<Record<SetId, number>>
  finalBossElements: Element[]
}

interface Art {
  element: Element
  landsAt: number
}

export function playRun(
  characterId: string,
  mode: ModeId,
  seed: number,
  lane: Lane,
  through = FINAL_WAVE,
  hunt?: SetId,
): Outcome {
  let run = startRun(characterId, mode, seed)
  const outcome: Omit<Outcome, 'run' | 'reached' | 'passed'> = {
    levelsAfterFirstWave: 0,
    readyForBoss: false,
    bossSeconds: {},
    ultimateWave: null,
    setPeak: { thienLoi: 0, huyenVu: 0 },
    fullSetWave: {},
    finalBossElements: [],
  }
  while (run.phase === 'battle') {
    const { wave } = run
    if (wave === OPENING_BOSS) outcome.readyForBoss = hasBuffAndLaneSkill(run, lane)
    recordSets(outcome, run)
    const world = createBattle(run)
    const arts = fight(run, world)
    if (wave === FINAL_WAVE) outcome.finalBossElements = landedElements(arts, world.time)
    if (world.status === 'fighting') break
    if (waveDef(wave).boss && world.status === 'cleared') outcome.bossSeconds[wave] = world.time
    run = finishWave(run, world)
    if (run.phase !== 'rest' || wave >= through) break
    run = rest(run, lane, hunt)
    if (wave === 1) outcome.levelsAfterFirstWave = Object.values(run.learned).reduce((sum, level) => sum + level, 0)
    if (run.learned.ultimate) outcome.ultimateWave ??= wave
    run = nextWave(run)
  }
  const passed = through >= FINAL_WAVE ? run.phase === 'won' : run.phase === 'rest' && run.wave === through
  return { ...outcome, run, reached: run.wave, passed }
}

function recordSets({ setPeak, fullSetWave }: Pick<Outcome, 'setPeak' | 'fullSetWave'>, { worn, wave }: Run): void {
  const counts = setCounts(worn)
  for (const { id, pieceIds } of GEAR_SETS) {
    const count = counts[id] ?? 0
    setPeak[id] = Math.max(setPeak[id], count)
    if (count === pieceIds.length) fullSetWave[id] ??= wave
  }
}

function hasBuffAndLaneSkill(run: Run, lane: Lane): boolean {
  return Boolean(run.learned.sharedBuff && run.learned[lane === 'a' ? 'skillA' : 'skillB'])
}

function landedElements(arts: Art[], endedAt: number): Element[] {
  return [...new Set(arts.filter((art) => art.landsAt <= endedAt).map((art) => art.element))]
}

function newArt(world: World, seen: number): Art | null {
  const master = world.enemies.find((enemy) => enemy.kind === 'voDienTongSu')
  if (!master || master.casts === seen) return null
  const warnings = world.telegraphs.filter((telegraph) => telegraph.attacker?.id === master.id)
  return { element: master.element, landsAt: world.time + Math.max(0, ...warnings.map(({ remaining }) => remaining)) }
}

function fight(run: Run, world: World): Art[] {
  const arts: Art[] = []
  let input: Input = { x: 0, y: 0, dash: false, aim: null, buffs: [false, false] }
  for (let step = 0; world.status === 'fighting' && world.time <= WAVE_TIME_LIMIT + STEP; step++) {
    if (step % DECISION_STEPS === 0) input = steer(world)
    else input = { ...input, dash: false }
    stepBattle(run, world, input)
    const art = newArt(world, arts.length)
    if (art) arts.push(art)
  }
  return arts
}
