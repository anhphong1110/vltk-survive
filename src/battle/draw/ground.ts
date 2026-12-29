import { sceneOfWave, type ZoneSceneId } from '../../art/artGroups.ts'
import type { Point } from '../../art/point.ts'
import { DROPS, DROPS_SPREAD, rainDrop, snowFlake, snowRadius, type Area } from '../../art/scenery/stage.ts'
import { BORDER_STRIP, FLOOR_TILE, ZONE_SCENERY, type ZoneScenery } from '../../art/scenery/zones.ts'
import { ARENA_HALF_DEPTH_SU, ARENA_HALF_WIDTH_SU } from '../../contracts/constants.ts'
import type { WorldSnapshot } from '../../contracts/snapshot.ts'
import { DEPTH_SCALE } from '../../shell/groundProjection.ts'
import { STRONGEST_SHAKE_SU } from '../geometry/shake.ts'
import type { StageView } from '../geometry/stageCamera.ts'
import { tileStarts, visibleTiles, zoneProps } from '../geometry/zoneLayout.ts'
import { WHOLE_IMAGE, type BattleLayers, type Painter } from '../layers.ts'
import type { ArtLoader } from '../phaser/artLoader.ts'

const RAIN_STREAK = { x: -6, y: 22 }
const RAIN_WIDTH = 2
const RAIN_COLOR = 0xafcde6
const SNOW_COLOR = 0xe8f0f6

const GRID_SU = 100
const GRID_WIDTH = 2
const GRID_COLOR = 0xffffff
const GRID_ALPHA = 0.06

const HALF_WIDTH = ARENA_HALF_WIDTH_SU
const HALF_DEPTH = ARENA_HALF_DEPTH_SU * DEPTH_SCALE
const STRIP_REACH = BORDER_STRIP.h

export function drawGround(
  layers: BattleLayers,
  world: Pick<WorldSnapshot, 'wave'>,
  seconds: number,
  lean: boolean,
  view: StageView,
  art: Pick<ArtLoader, 'has'>,
): void {
  const scene = sceneOfWave(world.wave)
  const scenery = ZONE_SCENERY[scene]
  const shaken = widened(view, STRONGEST_SHAKE_SU)
  if (art.has(`zone:${scene}`)) drawScene(layers, scene, scenery, shaken)
  else drawStandIn(layers.backdrop, scenery.baseColor, shaken)

  const { weather } = scenery
  if (weather === null) return
  const drops = dropsIn(view, DROPS[weather][lean ? 'lean' : 'full'])
  if (weather === 'rain') drawRain(layers.weather, seconds, view, drops)
  else drawSnow(layers.weather, seconds, view, drops)
}

function widened({ x, y, w, h }: StageView, by: number): StageView {
  return { x: x - by, y: y - by, w: w + 2 * by, h: h + 2 * by }
}

function overlaps(view: StageView, left: number, top: number, width: number, height: number): boolean {
  return left < view.x + view.w && left + width > view.x && top < view.y + view.h && top + height > view.y
}

function drawScene(layers: BattleLayers, scene: ZoneSceneId, scenery: ZoneScenery, view: StageView): void {
  const tile = { width: FLOOR_TILE.w, height: FLOOR_TILE.h, originX: 0, originY: 0 }
  for (const { x, y } of visibleTiles(view)) layers.backdrop.sprite(scenery.floor, WHOLE_IMAGE, x, y, tile)
  drawBorder(layers.backdrop, scenery.border, view)
  for (const { file, at, width, height, mirror } of zoneProps(scene)) {
    if (!overlaps(view, at.x - width / 2, at.y - height, width, height)) continue
    layers.props.sprite(file, WHOLE_IMAGE, at.x, at.y, { width, height, originX: 0.5, originY: 1, flip: mirror })
  }
}

function drawBorder(painter: Painter, file: string, view: StageView): void {
  const { w: length, h: depth } = BORDER_STRIP
  const strip = (x: number, y: number, angle: number) => {
    const upright = angle === 0 || angle === Math.PI
    const [width, height] = upright ? [length, depth] : [depth, length]
    if (!overlaps(view, x - width / 2, y - height / 2, width, height)) return
    painter.sprite(file, WHOLE_IMAGE, x, y, { width: length, height: depth, angle })
  }
  for (const start of tileStarts(-HALF_WIDTH - STRIP_REACH, HALF_WIDTH + STRIP_REACH, length)) {
    strip(start + length / 2, -HALF_DEPTH - depth / 2, Math.PI)
    strip(start + length / 2, HALF_DEPTH + depth / 2, 0)
  }
  for (const start of tileStarts(-HALF_DEPTH - STRIP_REACH, HALF_DEPTH + STRIP_REACH, length)) {
    strip(-HALF_WIDTH - depth / 2, start + length / 2, Math.PI / 2)
    strip(HALF_WIDTH + depth / 2, start + length / 2, -Math.PI / 2)
  }
}

function drawStandIn(painter: Painter, color: number, view: StageView): void {
  const right = view.x + view.w
  const bottom = view.y + view.h
  painter.draw('square', view.x + view.w / 2, view.y + view.h / 2, view.w, view.h, color)
  for (let x = Math.ceil(view.x / GRID_SU) * GRID_SU; x <= right; x += GRID_SU) {
    painter.line({ x, y: view.y }, { x, y: bottom }, GRID_WIDTH, GRID_COLOR, GRID_ALPHA)
  }
  const row = GRID_SU * DEPTH_SCALE
  for (let y = Math.ceil(view.y / row) * row; y <= bottom; y += row) {
    painter.line({ x: view.x, y }, { x: right, y }, GRID_WIDTH, GRID_COLOR, GRID_ALPHA)
  }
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
