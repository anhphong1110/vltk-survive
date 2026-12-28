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
import { STRONGEST_SHAKE_SU } from '../geometry/shake.ts'
import { ARENA_MARGIN_SU, type StageView } from '../geometry/stageCamera.ts'
import type { BattleLayers, Painter } from '../layers.ts'

const WHOLE_IMAGE = '__BASE'
const RAIN_STREAK = { x: -6, y: 22 }
const RAIN_WIDTH = 2
const RAIN_COLOR = 0xafcde6
const SNOW_COLOR = 0xe8f0f6

const BACKDROP_COVER = Math.max(
  (2 * (ARENA_HALF_WIDTH_SU + ARENA_MARGIN_SU + STRONGEST_SHAKE_SU)) / BACKDROP_SIZE.w,
  (2 * ((ARENA_HALF_DEPTH_SU + ARENA_MARGIN_SU) * DEPTH_SCALE + STRONGEST_SHAKE_SU)) / BACKDROP_SIZE.h,
)
const BACKDROP_PLACEMENT = { width: BACKDROP_SIZE.w * BACKDROP_COVER, height: BACKDROP_SIZE.h * BACKDROP_COVER }

export function drawGround(
  layers: BattleLayers,
  world: Readonly<WorldSnapshot>,
  seconds: number,
  lean: boolean,
  view: StageView,
): void {
  const { key, weather } = sceneOfWave(world.wave)
  layers.backdrop.sprite(BACKDROPS[key], WHOLE_IMAGE, 0, 0, BACKDROP_PLACEMENT)
  if (weather === null) return
  const drops = dropsIn(view, DROPS[weather][lean ? 'lean' : 'full'])
  if (weather === 'rain') drawRain(layers.weather, seconds, view, drops)
  else drawSnow(layers.weather, seconds, view, drops)
}

function dropsIn({ w, h }: Area, spreadDrops: number): number {
  return Math.round((spreadDrops * w * h) / (DROPS_SPREAD.w * DROPS_SPREAD.h))
}

function onStage(view: StageView, drop: Point): Point {
  return { x: view.x + drop.x, y: view.y + drop.y }
}

function drawRain(painter: Painter, seconds: number, view: StageView, drops: number): void {
  for (let i = 1; i <= drops; i++) {
    const { x, y } = onStage(view, rainDrop(i, seconds, view))
    painter.line({ x, y }, { x: x + RAIN_STREAK.x, y: y + RAIN_STREAK.y }, RAIN_WIDTH, RAIN_COLOR, 0.34)
  }
}

function drawSnow(painter: Painter, seconds: number, view: StageView, flakes: number): void {
  for (let i = 1; i <= flakes; i++) {
    const { x, y } = onStage(view, snowFlake(i, seconds, view))
    const size = snowRadius(i) * 2
    painter.draw('disc', x, y, size, size, SNOW_COLOR, 0.6)
  }
}
