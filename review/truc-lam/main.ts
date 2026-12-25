import { MOTION_FRAMES } from '../../src/art/figures/types'
import { VIEW } from '../../src/sim/arena'
import { bindControls, MOTION_NAMES } from './controls'
import { surface } from './dom'
import { frame } from './motion'
import { loadImages } from './gallery/assets'
import { createComparisons } from './gallery/compare'
import { bindScene } from './gallery/pickers'
import { renderCampaign } from './gallery/panels/campaign'
import { renderCollection, renderShop } from './gallery/panels/gear'
import { renderIcons, renderTree, renderVariants } from './gallery/panels/skills'
import { renderSources, reportAssets } from './gallery/panels/sources'
import { createShow } from './gallery/show'
import { nameOf, store, type Config, type Gallery } from './gallery/store'
import type { Journey } from './gallery/journey'
import { createState, hipOf, simulate } from './player'
import { cameraAround } from './scene'
import { sceneKey, tick } from './stage'

const ZOOM_SIZE = 360
const SCENE_NAMES = { day: 'Trúc Lâm ngày', rain: 'Trúc Lâm mưa đêm', town: 'Cổ Trấn', snow: 'Tuyết Sơn' }
const START: Config = {
  stage: 1,
  skill: 'lienLoi',
  rank: 4,
  variant: undefined,
  count: 12,
  reduceFlash: false,
  relics: true,
}
const EMPTY: Journey = {
  worn: {},
  relics: [],
  manuals: [],
  claimed: [],
  learned: ['loiTrong'],
  marked: false,
  run: 0,
  coins: 600,
  found: [],
  activated: [],
}

export async function mount(root: HTMLElement): Promise<void> {
  const { images, missing } = await loadImages()
  const part = (id: string) => root.querySelector<HTMLElement>(`#${id}`)!
  reportAssets(images, missing, part('status'))
  root.querySelector('#boot')?.remove()

  const gallery: Gallery = { images, config: store(START), journey: store(EMPTY) }
  const state = createState()
  state.foes = []
  state.threats = true
  const view = surface('view', VIEW.w, VIEW.h)
  const zoom = surface('zoomed', ZOOM_SIZE, ZOOM_SIZE)
  const show = createShow(state, gallery)
  const refresh = bindControls(state, view.canvas, () => {})
  bindScene(gallery)
  renderTree(gallery, part('tree'))
  renderVariants(gallery, part('variants'))
  const compare = createComparisons(gallery, part('compare'))
  renderCampaign(gallery, part('campaign'))
  renderShop(gallery, part('shop'))
  renderCollection(gallery, part('collection'))
  renderIcons(gallery, part('icons'))
  renderSources(part('sources'))

  const meter = part('meter')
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
    const moment = show.moment()
    show.paint(view, gallery, moment, show.camera())
    const span = ZOOM_SIZE / state.zoom
    const { labels } = state
    state.labels = false
    show.paint(zoom, gallery, moment, cameraAround(hipOf(state.hero), span, span))
    state.labels = labels
    compare(state.time)
    frames++
    if (state.paused || now - since >= 500) {
      const fps = state.paused ? '—' : Math.round((frames * 1000) / (now - since))
      const { motion, seconds } = moment.pose
      const { config } = moment
      const where = config.stage === 'practice' ? 'Sân tập' : `Ải ${config.stage}`
      meter.textContent = [
        `${fps} khung/giây`,
        `${where} · ${SCENE_NAMES[sceneKey(config.stage)]}`,
        `${config.count} quái · ${nameOf(config.skill)} ${config.rank}`,
        `${MOTION_NAMES[motion]} ${frame(motion, seconds) + 1}/${MOTION_FRAMES[motion]}`,
      ].join(' · ')
      frames = 0
      since = now
    }
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
}

void mount(document.getElementById('app')!)
