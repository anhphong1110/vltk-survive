import { BOSS_STATS, isBoss } from '../../../src/data/bosses'
import { SCARF_COLORS } from '../../../src/art/palette'
import { viewRect, type Point } from '../../../src/sim/arena'
import { drawEffect } from '../effect-art'
import { effectTargets, plan, planLength, type Cue, type EffectId, type Part } from '../effects'
import { ALLY_SCARF, drawFigure, foeCell, foeKey, RUN_FRAMES, type Figure } from '../foes'
import { drawHero, FEET_BELOW_CENTER, feetOf, type Pose } from '../hero'
import { cast, hipOf, poseOf, type State } from '../player'
import { behindHero, drawTrail, type Camera } from '../scene'
import { ALLY_OFFSETS, drawGround, FOE_FPS, type Stage } from '../stage'
import { encounter, population, type Actor, type Aims, type Encounter } from './encounter'
import { nameOf, type Config, type Gallery } from './store'

const ATTACKS: ReadonlySet<EffectId> = new Set(['lienLoi', 'thienKiep', 'loiTrong', 'tranPhu'])
const SCARVES = Object.values(SCARF_COLORS)
const RELIC_FROM = { hoPhuHacLam: 6, denHongCham: 11, songDaoKhuyet: 16 }
const REPEAT_DELAY = 0.35
const UNREPEATED: ReadonlySet<string> = new Set(['arrow', 'warning', 'flash'])
const POPULATION: readonly (keyof Config)[] = ['stage', 'count']
const RECAST: readonly (keyof Config)[] = [...POPULATION, 'skill', 'rank', 'variant', 'reduceFlash']

export const relicActive = (config: Config, relic: keyof typeof RELIC_FROM) =>
  config.relics && (config.stage === 'practice' || config.stage >= RELIC_FROM[relic])

interface Shown {
  cue: Cue
  parts: Part[]
  at: number
}

export interface Moment {
  stage: Stage
  time: number
  hero: Point
  pose: Pose
  config: Config
  scene: Encounter
  effect: Shown
  since: number
}

export function createShow(state: State, { config }: Gallery) {
  let foes: Actor[] = []
  let shown: Shown | null = null
  let seen = Number.NaN
  let tip = hipOf(state.hero)
  let applied: Config | null = null
  let resets = state.resets
  const aims: Aims = new Map()
  config.watch(next => {
    const changed = (keys: readonly (keyof Config)[]) => keys.some(key => applied?.[key] !== next[key])
    if (changed(POPULATION)) {
      foes = population(next.stage, next.count)
      aims.clear()
    }
    if (changed(RECAST)) {
      state.stage = next.stage
      shown = null
      cast(state, false)
      seen = Number.NaN
    }
    applied = next
  })

  function start(scene: Encounter): Shown {
    const { skill, rank, variant, reduceFlash } = config.get()
    const spots = scene.actors.map(actor => actor.at)
    const feet = feetOf(state.hero)
    const targets = effectTargets(skill, rank, variant, spots, feet)
    const cue: Cue = { id: skill, rank, variant, targets, reduceFlash, lean: state.lean }
    return { cue, parts: plan(cue, { feet, tip }), at: state.castAt }
  }

  function moment(): Moment {
    if (state.resets !== resets) {
      aims.clear()
      resets = state.resets
    }
    const scene = encounter(foes, state.time, state.hero, aims)
    const finished = !shown || state.castAt < shown.at || state.castAt - shown.at >= planLength(shown.parts)
    if (state.castAt !== seen && (finished || state.posed)) shown = start(scene)
    seen = state.castAt
    const effect = shown ?? (shown = start(scene))
    return {
      stage: state.stage,
      time: state.time,
      hero: state.hero,
      pose: poseOf(state),
      config: config.get(),
      scene,
      effect,
      since: state.time - effect.at,
    }
  }

  function paint(ctx: CanvasRenderingContext2D, gallery: Gallery, at: Moment, camera: Camera) {
    const { images } = gallery
    const { hero, scene, time, effect, since } = at
    const scale = ctx.canvas.width / camera.w
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
    ctx.setTransform(scale, 0, 0, scale, -camera.x * scale, -camera.y * scale)
    ctx.imageSmoothingQuality = 'high'
    drawGround(ctx, images, at.stage, time, state.lean)
    drawAuras(ctx, scene)
    const hazards = state.threats ? scene : { warnings: [], shots: [] }
    const cue = { ...effect.cue, hazards }
    const live = () => ({ feet: feetOf(hero), tip })
    const echoing = ATTACKS.has(effect.cue.id) && relicActive(at.config, 'songDaoKhuyet')
    const repeated = echoing ? effect.parts.filter(p => !UNREPEATED.has(p.key)) : []
    drawEffect(ctx, images, cue, effect.parts, since, 'ground', live())
    drawEffect(ctx, images, cue, repeated, since - REPEAT_DELAY, 'ground', live())
    const figures = figuresOf(at)
    const draw = (behind: boolean) => {
      for (const figure of figures) if (behindHero(figure.at, hero) === behind) drawFigure(ctx, images, figure, hero)
    }
    draw(true)
    const { motion, step } = at.pose
    if (motion === 'dash' && step !== null && state.travel !== null) {
      drawTrail(ctx, images, at.pose, hero, state.travel)
    }
    tip = drawHero(ctx, images, at.pose, hero)
    draw(false)
    if (relicActive(at.config, 'denHongCham')) drawNeedles(ctx, foes, time)
    drawEffect(ctx, images, cue, repeated, since - REPEAT_DELAY, 'air', live())
    drawEffect(ctx, images, cue, effect.parts, since, 'air', live())
    if (state.labels) drawLabels(ctx, at, camera)
  }

  return { moment, paint, camera: () => viewRect(state.hero) }
}

function figuresOf({ scene, hero, time, config }: Moment): Figure[] {
  const beat = Math.floor(time * FOE_FPS)
  const figures = scene.actors.map((actor, i): Figure => ({
    at: actor.at,
    key: foeKey(actor.kind, actor.twin),
    frame: (beat + i) % RUN_FRAMES,
    scarf: actor.element ? SCARF_COLORS[actor.element] : SCARVES[i % SCARVES.length]!,
  }))
  if (relicActive(config, 'hoPhuHacLam')) {
    figures.push(...ALLY_OFFSETS.map((offset, i): Figure => ({
      at: { x: hero.x + offset.x, y: hero.y + offset.y },
      key: 'ally',
      frame: (beat + i * 3) % RUN_FRAMES,
      scarf: ALLY_SCARF,
      ally: true,
    })))
  }
  return figures.sort((a, b) => a.at.y - b.at.y)
}

function drawAuras(ctx: CanvasRenderingContext2D, scene: Encounter) {
  ctx.lineWidth = 1.5
  ctx.setLineDash([6, 5])
  ctx.strokeStyle = 'rgba(255, 130, 90, 0.55)'
  for (const { at, radius } of scene.auras.slice(0, 12)) {
    ctx.beginPath()
    ctx.arc(at.x, at.y, radius, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.setLineDash([])
  for (const { at, element } of scene.actors) {
    if (!element) continue
    ctx.strokeStyle = SCARF_COLORS[element]
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.ellipse(at.x, at.y, 40, 15, 0, 0, Math.PI * 2)
    ctx.stroke()
  }
}

function drawNeedles(ctx: CanvasRenderingContext2D, foes: readonly Actor[], time: number) {
  const fallen = foes[(Math.floor(time / 2) * 7) % Math.max(1, foes.length)]
  const age = time % 2
  if (!fallen || age >= 0.7) return
  ctx.strokeStyle = '#f6d98a'
  ctx.lineWidth = 2
  ctx.beginPath()
  for (let i = 0; i < 8; i++) {
    const [x, y] = [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)]
    const reach = 8 + 90 * age
    ctx.moveTo(fallen.at.x + x * reach, fallen.at.y - FEET_BELOW_CENTER + y * reach)
    ctx.lineTo(fallen.at.x + x * (reach + 8), fallen.at.y - FEET_BELOW_CENTER + y * (reach + 8))
  }
  ctx.stroke()
}

function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string) {
  ctx.font = '600 10px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.lineWidth = 3
  ctx.strokeStyle = 'rgba(8, 14, 20, 0.85)'
  ctx.strokeText(text, x, y)
  ctx.fillStyle = color
  ctx.fillText(text, x, y)
}

function drawLabels(ctx: CanvasRenderingContext2D, { hero, scene, config }: Moment, camera: Camera) {
  label(ctx, 'Trương Cổ', hero.x, hero.y - 44, '#fff3d6')
  for (const actor of scene.actors) {
    if (!isBoss(actor.kind)) continue
    const twin = actor.kind === 'songSu' ? [' · anh', ' · em'][actor.twin] : ''
    const top = actor.at.y - foeCell(foeKey(actor.kind, actor.twin)).size + 4
    label(ctx, `${BOSS_STATS[actor.kind].name}${twin}`, actor.at.x, top, '#ffb08a')
  }
  const repeat = relicActive(config, 'songDaoKhuyet') && ATTACKS.has(config.skill) ? ' · Song Đao lặp chiêu' : ''
  label(ctx, `${nameOf(config.skill)} cấp ${config.rank}${repeat}`, camera.x + camera.w / 2, camera.y + 18, '#ffdc82')
}
