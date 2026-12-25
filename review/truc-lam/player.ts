import type { Motion } from '../../src/art/figures/types'
import { ARENA, viewRect, type Point } from '../../src/sim/arena'
import type { Pose } from './hero'
import { advance, angleOf, DIRS, face, MOTION_FPS, stride, type Dir } from './motion'
import { pickTargets, SPELL_LENGTH, type Spell } from './spells'
import { crowd, type Stage } from './stage'

export interface State {
  aim: Dir
  travel: Dir | null
  motion: Motion
  tier: Pose['tier']
  stage: Stage
  spell: Spell
  count: number
  zoom: number
  paused: boolean
  loop: boolean
  labels: boolean
  lean: boolean
  threats: boolean
  recenter: boolean
  time: number
  castAt: number
  posed: boolean
  resets: number
  hero: Point
  pointer: Point | null
  step: Dir | null
  foes: Point[]
  locked: Point[]
}

export const HOME: Point = { x: ARENA.w / 2, y: ARENA.h / 2 }
export const CAST_PERIOD = 24 / MOTION_FPS.runCast

const SPEED: Record<Motion, number> = { idle: 0, run: 90, dash: 520, cast: 0, runCast: 90 }
const DASH = { duration: 0.2, every: 0.8 }
const THRUST_TIME = 3 / MOTION_FPS.runCast
const RUN_CAST_TIME = 8 / MOTION_FPS.runCast
const CAST_TIME = 3 / MOTION_FPS.cast
const EPSILON = 1e-9
const KEYS: Record<string, Point> = {
  KeyW: { x: 0, y: -1 },
  KeyS: { x: 0, y: 1 },
  KeyA: { x: -1, y: 0 },
  KeyD: { x: 1, y: 0 },
}

export const hipOf = (at: Point): Point => ({ x: at.x, y: at.y - 15 })
export const isMoveKey = (code: string) => code in KEYS

export function keyTravel(codes: Iterable<string>): Dir | null {
  let x = 0
  let y = 0
  for (const code of codes) {
    x += KEYS[code]!.x
    y += KEYS[code]!.y
  }
  return x === 0 && y === 0 ? null : DIRS[(Math.round(Math.atan2(y, x) / (Math.PI / 4)) + 8) % 8]!
}

export function createState(): State {
  const state: State = {
    aim: 0,
    travel: 4,
    motion: 'runCast',
    tier: 2,
    stage: 1,
    spell: 'lienLoi',
    count: 12,
    zoom: 3,
    paused: false,
    loop: true,
    labels: true,
    lean: false,
    threats: false,
    recenter: true,
    time: 0,
    castAt: 0,
    posed: false,
    resets: 0,
    hero: { ...HOME },
    pointer: null,
    step: null,
    foes: crowd(12),
    locked: [],
  }
  refreshStep(state)
  rewind(state)
  return state
}

function rewind(state: State) {
  state.time = 0
  state.castAt = THRUST_TIME - CAST_PERIOD
  state.posed = false
  state.locked = []
}

export function cast(state: State, posed = true) {
  state.castAt = state.time
  state.posed = posed
  state.locked = pickTargets(state.spell, state.foes, hipOf(state.hero))
}

export function reset(state: State) {
  rewind(state)
  state.resets++
  state.hero = { ...HOME }
  refreshStep(state)
}

export function aimAtPointer(state: State) {
  if (!state.pointer) return
  const view = viewRect(state.hero)
  const toPointer = { x: view.x + state.pointer.x - state.hero.x, y: view.y + state.pointer.y - state.hero.y }
  state.aim = face(toPointer, state.aim)
}

const dashedFor = (time: number) =>
  Math.floor(time / DASH.every) * DASH.duration + Math.min(time % DASH.every, DASH.duration)

function travelled({ motion, time }: State, seconds: number): number {
  const moving = motion === 'dash' ? dashedFor(time) - dashedFor(time - seconds) : seconds
  return SPEED[motion] * moving
}

function move(state: State, seconds: number) {
  const before = state.hero
  let after = before
  if (state.travel !== null) {
    const angle = angleOf(state.travel)
    const length = travelled(state, seconds)
    const wanted = { x: before.x + Math.cos(angle) * length, y: before.y + Math.sin(angle) * length }
    after = advance(wanted, { x: 0, y: 0 })
    const blocked = after.x !== wanted.x || after.y !== wanted.y
    state.hero = state.recenter && blocked ? { ...HOME } : after
  }
  aimAtPointer(state)
  state.step = stride(before, after, state.aim)
}

function loopCast(state: State, seconds: number) {
  const cycle = Math.floor((state.time - THRUST_TIME) / CAST_PERIOD + EPSILON)
  const due = THRUST_TIME + cycle * CAST_PERIOD
  if (due < state.time - seconds - EPSILON) return
  if (due <= state.castAt || due < state.castAt + SPELL_LENGTH) return
  cast(state, false)
  state.castAt = due
}

export function simulate(state: State, seconds: number) {
  if (seconds <= 0) return
  state.time += seconds
  move(state, seconds)
  if (state.loop) loopCast(state, seconds)
}

export function refreshStep(state: State) {
  const resting = state.motion === 'dash' && state.time % DASH.every >= DASH.duration
  if (state.travel === null || SPEED[state.motion] === 0 || resting) state.step = null
  else state.step = (((state.travel - state.aim + 8) % 8) as Dir)
}

export function poseOf(state: State): Pose {
  const { aim, step, tier, time } = state
  const since = time - state.castAt
  let motion = state.motion
  const restingBetweenDashes = motion === 'dash' && state.travel !== null
  if ((motion === 'run' || restingBetweenDashes) && step === null) motion = 'idle'
  if (state.posed && motion === 'run' && since < RUN_CAST_TIME) motion = 'runCast'
  if (state.posed && motion === 'idle' && since < CAST_TIME) motion = 'cast'
  return { aim, step, tier, motion, seconds: motion === 'cast' ? since : time }
}
