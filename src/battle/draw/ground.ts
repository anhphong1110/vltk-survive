import { sceneOfWave } from '../../art/manifest.ts'
import type { Point } from '../../art/point.ts'
import {
  BACKDROPS,
  BACKDROP_SIZE,
  DROPS,
  DROPS_SPREAD,
  rainDrop,
  snowFlake,
  snowRadius,
  type Area,
} from '../../art/scenery/stage.ts'
import { ARENA_HALF_DEPTH_SU, ARENA_HALF_WIDTH_SU } from '../../contracts/constants.ts'
import type { WorldSnapshot } from '../../contracts/snapshot.ts'
import { DEPTH_SCALE } from '../../shell/groundProjection.ts'
import { ARENA_MARGIN_SU, type StageView } from '../geometry/stageCamera.ts'
import type { BattleLayers, Painter } from '../layers.ts'

const WHOLE_IMAGE = '__BASE'
const STAGE_UNITS_PER_V1_UNIT = 2
const RAIN_COLOR = 0xafcde6
const SNOW_COLOR = 0xe8f0f6
const DEFAULT_VIEW: StageView = { x: -640, y: -360, w: 1280, h: 720 }

const BACKDROP_COVER = Math.max(
  (2 * (ARENA_HALF_WIDTH_SU + ARENA_MARGIN_SU)) / BACKDROP_SIZE.w,
  (2 * (ARENA_HALF_DEPTH_SU + ARENA_MARGIN_SU) * DEPTH_SCALE) / BACKDROP_SIZE.h,
)
const BACKDROP_PLACEMENT = { width: BACKDROP_SIZE.w * BACKDROP_COVER, height: BACKDROP_SIZE.h * BACKDROP_COVER }

export function drawGround(
  layers: BattleLayers,
  world: Readonly<WorldSnapshot>,
  seconds: number,
  lean: boolean,
  view: StageView = DEFAULT_VIEW,
): void {
  const { key, weather } = sceneOfWave(world.wave)
  layers.backdrop.sprite(BACKDROPS[key], WHOLE_IMAGE, 0, 0, BACKDROP_PLACEMENT)
  if (weather === null) return
  const sky = { w: view.w / STAGE_UNITS_PER_V1_UNIT, h: view.h / STAGE_UNITS_PER_V1_UNIT }
  const drops = dropsIn(sky, DROPS[weather][lean ? 'lean' : 'full'])
  if (weather === 'rain') drawRain(layers.weather, seconds, view, sky, drops)
  else drawSnow(layers.weather, seconds, view, sky, drops)
}

function dropsIn({ w, h }: Area, spreadDrops: number): number {
  return Math.round((spreadDrops * w * h) / (DROPS_SPREAD.w * DROPS_SPREAD.h))
}

function onStage(view: StageView, drop: Point): Point {
  return { x: view.x + drop.x * STAGE_UNITS_PER_V1_UNIT, y: view.y + drop.y * STAGE_UNITS_PER_V1_UNIT }
}

function drawRain(painter: Painter, seconds: number, view: StageView, sky: Area, drops: number): void {
  for (let i = 1; i <= drops; i++) {
    const { x, y } = onStage(view, rainDrop(i, seconds, sky))
    const tail = { x: x - 3 * STAGE_UNITS_PER_V1_UNIT, y: y + 11 * STAGE_UNITS_PER_V1_UNIT }
    painter.line({ x, y }, tail, STAGE_UNITS_PER_V1_UNIT, RAIN_COLOR, 0.34)
  }
}

function drawSnow(painter: Painter, seconds: number, view: StageView, sky: Area, flakes: number): void {
  for (let i = 1; i <= flakes; i++) {
    const { x, y } = onStage(view, snowFlake(i, seconds, sky))
    const size = snowRadius(i) * 2 * STAGE_UNITS_PER_V1_UNIT
    painter.draw('disc', x, y, size, size, SNOW_COLOR, 0.6)
  }
}
