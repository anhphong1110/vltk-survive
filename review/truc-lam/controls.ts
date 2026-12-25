import type { Motion } from '../../src/art/figures/types'
import { VIEW } from '../../src/sim/arena'
import { MOTION_FPS, type Dir } from './motion'
import { aimAtPointer, cast, isMoveKey, keyTravel, poseOf, refreshStep, reset, simulate, type State } from './player'
import { SPELL_NAMES, SPELLS } from './spells'
import { crowd, type Stage } from './stage'

const ARROWS = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗']
const DIR_NAMES = ['phải', 'phải xuống', 'xuống', 'trái xuống', 'trái', 'trái lên', 'lên', 'phải lên']
const COMPASS = [5, 6, 7, 4, null, 0, 3, 2, 1] as const
export const MOTION_NAMES: Record<Motion, string> = {
  idle: 'Đứng',
  run: 'Chạy',
  dash: 'Lướt',
  cast: 'Thi triển',
  runCast: 'Chạy đánh',
}
interface Option<T> {
  value: T
  text: string
  title?: string
}

type Refresh = () => void

const find = <T extends HTMLElement>(id: string) => document.getElementById(id) as T

function choices<T>(
  host: HTMLElement,
  options: (Option<T> | null)[],
  current: () => T,
  choose: (value: T) => void,
  refreshAll: Refresh,
): Refresh {
  const buttons = options.map(option => {
    if (!option) return host.appendChild(document.createElement('span'))
    const button = host.appendChild(document.createElement('button'))
    button.type = 'button'
    button.textContent = option.text
    button.title = option.title ?? option.text
    button.addEventListener('click', () => {
      choose(option.value)
      refreshAll()
    })
    return button
  })
  return () =>
    options.forEach((option, i) => {
      if (option) buttons[i]!.setAttribute('aria-pressed', String(option.value === current()))
    })
}

function compass<T extends Dir | null>(center: Option<T> | null): (Option<T> | null)[] {
  return COMPASS.map(dir =>
    dir === null ? center : { value: dir as T, text: ARROWS[dir]!, title: DIR_NAMES[dir]! },
  )
}

function toggle(id: string, state: State, key: 'loop' | 'labels' | 'lean' | 'threats' | 'recenter') {
  const box = find<HTMLInputElement>(id)
  box.checked = state[key]
  box.addEventListener('change', () => (state[key] = box.checked))
}

export function stepOnce(state: State) {
  state.paused = true
  simulate(state, 1 / MOTION_FPS[poseOf(state).motion])
}

export function bindControls(state: State, view: HTMLCanvasElement): Refresh {
  const refreshers: Refresh[] = []
  const refresh = () => refreshers.forEach(run => run())
  const group = <T>(id: string, options: (Option<T> | null)[], current: () => T, choose: (value: T) => void) =>
    refreshers.push(choices(find(id), options, current, choose, refresh))

  const turn = (aim: Dir) => {
    state.aim = aim
    refreshStep(state)
  }
  const go = (travel: Dir | null) => {
    state.travel = travel
    refreshStep(state)
  }

  group('aim', compass<Dir>(null), () => state.aim, turn)
  group('travel', compass<Dir | null>({ value: null, text: '■', title: 'đứng tại chỗ' }), () => state.travel, go)
  group(
    'motion',
    (Object.keys(MOTION_NAMES) as Motion[]).map(value => ({ value, text: MOTION_NAMES[value] })),
    () => state.motion,
    motion => {
      state.motion = motion
      refreshStep(state)
      if (motion === 'cast') cast(state, false)
    },
  )
  group(
    'tier',
    ([0, 1, 2, 3] as const).map(value => ({ value, text: ['Không', 'I', 'II', 'III'][value]! })),
    () => state.tier,
    tier => (state.tier = tier),
  )
  group<Stage>(
    'stage',
    [
      { value: 1, text: 'Ải 1–4 · ngày' },
      { value: 5, text: 'Ải 5 · mưa đêm' },
      { value: 6, text: 'Ải 6 · ngày' },
      { value: 'practice', text: 'Sân tập' },
    ],
    () => state.stage,
    stage => (state.stage = stage),
  )
  group(
    'spell',
    SPELLS.map(value => ({ value, text: SPELL_NAMES[value] })),
    () => state.spell,
    spell => {
      state.spell = spell
      cast(state)
    },
  )
  group(
    'count',
    [12, 60, 300].map(value => ({ value, text: String(value) })),
    () => state.count,
    count => {
      state.count = count
      state.foes = crowd(count)
      cast(state, false)
    },
  )

  toggle('loop', state, 'loop')
  toggle('labels', state, 'labels')
  toggle('lean', state, 'lean')
  toggle('threats', state, 'threats')
  toggle('recenter', state, 'recenter')

  const zoom = find<HTMLInputElement>('zoom')
  zoom.value = String(state.zoom)
  zoom.addEventListener('input', () => (state.zoom = Number(zoom.value)))

  const play = find<HTMLButtonElement>('play')
  refreshers.push(() => (play.textContent = state.paused ? '▶ Phát' : '❚❚ Tạm dừng'))
  const togglePlay = () => {
    state.paused = !state.paused
    refresh()
  }
  const step = () => {
    stepOnce(state)
    refresh()
  }
  play.addEventListener('click', togglePlay)
  find('step').addEventListener('click', step)
  find('reset').addEventListener('click', () => reset(state))
  find('cast').addEventListener('click', () => cast(state))

  const aimAt = (event: PointerEvent) => {
    const box = view.getBoundingClientRect()
    state.pointer = {
      x: ((event.clientX - box.left) / box.width) * VIEW.w,
      y: ((event.clientY - box.top) / box.height) * VIEW.h,
    }
    const before = state.aim
    aimAtPointer(state)
    if (state.aim !== before) {
      refreshStep(state)
      refresh()
    }
  }
  view.addEventListener('pointermove', aimAt)
  view.addEventListener('pointerleave', () => (state.pointer = null))
  view.addEventListener('pointerdown', event => {
    aimAt(event)
    cast(state)
  })

  const held = new Set<string>()
  const steer = () => {
    go(keyTravel(held))
    refresh()
  }
  window.addEventListener('keydown', event => {
    const onWidget = event.target instanceof HTMLButtonElement || event.target instanceof HTMLInputElement
    if (event.ctrlKey || event.metaKey || event.altKey) return
    if (isMoveKey(event.code)) {
      held.add(event.code)
      steer()
    } else if (event.code === 'Space' && !onWidget) togglePlay()
    else if (event.code === 'Period') step()
    else return
    event.preventDefault()
  })
  window.addEventListener('keyup', event => {
    if (held.delete(event.code)) steer()
  })
  window.addEventListener('blur', () => {
    if (held.size === 0) return
    held.clear()
    steer()
  })

  refresh()
  return refresh
}
