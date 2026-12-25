import { MOTION_FRAMES } from '../../src/art/figures/types'
import { VIEW, viewRect } from '../../src/sim/arena'
import { loadImages, sources } from './assets'
import { bindControls, MOTION_NAMES, type Group } from './controls'
import { surface } from './dom'
import { renderIcons } from './icons'
import { frame, MOTION_FPS } from './motion'
import { CAST_PERIOD, cast, createState, HOME, hipOf, poseOf, simulate, type State } from './player'
import { cameraAround, paint, type Scene } from './scene'
import { pickTargets, SPELL_NAMES, SPELLS, type Spell } from './spells'
import { crowd, tick, type Stage } from './stage'

const ZOOM_SIZE = 360
const COMPARE = { w: 420, h: 280 }

function pilotGroups(state: State, group: Group) {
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
}

const liveScene = (state: State): Scene => ({
  ...state,
  pose: poseOf(state),
  since: state.time - state.castAt,
})

function compareScene(state: State, spell: Spell): Scene {
  const since = state.time % CAST_PERIOD
  const casting = since < 3 / MOTION_FPS.cast
  return {
    ...state,
    spell,
    hero: HOME,
    pose: { aim: state.aim, step: null, tier: state.tier, motion: casting ? 'cast' : 'idle', seconds: since },
    locked: pickTargets(spell, state.foes, hipOf(HOME)),
    since,
    labels: false,
  }
}

function showSources(host: HTMLElement, data: unknown) {
  host.textContent = data ? JSON.stringify(data, null, 2) : 'Chưa có assets/sources.json.'
}

async function mount() {
  const { images, missing } = await loadImages()
  const state = createState()
  const view = surface('view', VIEW.w, VIEW.h)
  const zoom = surface('zoomed', ZOOM_SIZE, ZOOM_SIZE)
  const panes = SPELLS.map(spell => ({ spell, ctx: surface(`compare-${spell}`, COMPARE.w, COMPARE.h) }))
  const status = document.getElementById('status')!
  const meter = document.getElementById('meter')!

  document.getElementById('boot')?.remove()
  if (missing.length) {
    status.textContent = `Thiếu hoặc không giải mã được: ${missing.join(', ')}`
    status.classList.add('bad')
  } else status.textContent = 'Đã giải mã đủ 10 ảnh cục bộ.'
  status.dataset.missing = String(missing.length)
  renderIcons(document.getElementById('icons')!, images)
  showSources(document.getElementById('sources')!, sources())

  const refresh = bindControls(state, view.canvas, group => pilotGroups(state, group))
  let shownAim = state.aim

  let previous = performance.now()
  let frames = 0
  let since = previous
  const loop = (now: number) => {
    const delta = (now - previous) / 1000
    previous = now
    simulate(state, tick(state.time, delta, state.paused) - state.time)
    if (state.aim !== shownAim) {
      shownAim = state.aim
      refresh()
    }
    const live = liveScene(state)
    paint(view, images, live, viewRect(state.hero))
    const span = ZOOM_SIZE / state.zoom
    paint(zoom, images, { ...live, labels: false }, cameraAround(hipOf(state.hero), span, span))
    for (const pane of panes)
      paint(pane.ctx, images, compareScene(state, pane.spell), cameraAround(HOME, COMPARE.w, COMPARE.h))
    frames++
    if (state.paused || now - since >= 500) {
      const fps = state.paused ? '—' : Math.round((frames * 1000) / (now - since))
      const { motion, seconds } = live.pose
      const pose = `${MOTION_NAMES[motion]} ${frame(motion, seconds) + 1}/${MOTION_FRAMES[motion]}`
      meter.textContent = `${fps} khung/giây · ${state.count} quái · ${pose}`
      frames = 0
      since = now
    }
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
}

void mount()
