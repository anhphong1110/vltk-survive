import { expect, test } from 'vitest'
import { StageCamera } from '../../src/battle/geometry/stageCamera.ts'
import { DEPTH_SCALE } from '../../src/shell/groundProjection.ts'

const at = (w: number, h: number, x = 0, z = 0) => {
  const camera = new StageCamera()
  camera.resize(w, h)
  camera.follow(x, z)
  return camera
}
const ground = (camera: StageCamera, x: number, y: number) => camera.screenToGround(x, y, { x: 0, z: 0 })

test('shows 1280 by 1044 su at 16:9', () => {
  const corner = ground(at(1280, 720), 1, 1)
  expect(corner.x).toBeCloseTo(640.3, 1)
  expect(corner.z).toBeCloseTo(-522, 1)
})

test.each([[1280, 720], [1920, 1080], [360, 800], [800, 360], [2560, 1080]])('never shows less than the minimum at %ix%i', (w, h) => {
  const corner = ground(at(w, h), 1, -1)
  expect(corner.x * 2).toBeGreaterThanOrEqual(499.9)
  expect(corner.z * 2).toBeGreaterThanOrEqual(1043.9)
})

test('stops 120 su past the arena and still aims where the pointer is', () => {
  const camera = at(1280, 720, 1200, 1200)
  const edge = ground(camera, 1, -1)
  expect(edge.x).toBeCloseTo(1320, 1)
  expect(edge.z).toBeCloseTo(1320, 1)
})

test('stays centred on an axis that shows more than the arena', () => {
  const camera = at(5000, 500, 1200, 1200)
  expect(camera.centerX).toBe(0)
  expect(camera.centerZ).toBeGreaterThan(0)
})

test('aims correctly right after the window changes size', () => {
  const camera = at(1280, 720, 1200, 0)
  camera.resize(1000, 1000)
  camera.follow(1200, 0)
  expect(ground(camera, 1, 0).x).toBeCloseTo(1320, 1)
})

const drawnAt = (camera: StageCamera, w: number, h: number, x: number, z: number) => ({
  x: ((x - camera.centerX) * camera.zoom) / (w / 2),
  y: (-(z - camera.centerZ) * DEPTH_SCALE * camera.zoom) / (h / 2),
})

const roundTrip = (camera: StageCamera, w: number, h: number, x: number, z: number) => {
  const ndc = drawnAt(camera, w, h, x, z)
  return ground(camera, ndc.x, ndc.y)
}

test.each([[1280, 720], [360, 800]])('the pointer finds a drawn point at a clamped position (%ix%i)', (w, h) => {
  const camera = at(w, h, -1200, 1200)
  const found = roundTrip(camera, w, h, -1100, 950)
  expect(found.x).toBeCloseTo(-1100)
  expect(found.z).toBeCloseTo(950)
})

test('the pointer finds a drawn point after a resize', () => {
  const camera = at(1280, 720, 300, -400)
  camera.resize(844, 390)
  camera.follow(300, -400)
  const found = roundTrip(camera, 844, 390, 410, -260)
  expect(found.x).toBeCloseTo(410)
  expect(found.z).toBeCloseTo(-260)
})

test('re-centres on the hero as soon as the window changes size', () => {
  const camera = at(1280, 720, 900, -800)
  camera.resize(360, 800)
  const fresh = at(360, 800, 900, -800)
  expect([camera.centerX, camera.centerZ]).toEqual([fresh.centerX, fresh.centerZ])
})

test('reports the view it shows in stage units', () => {
  const view = at(1280, 720, 1200, 1200).stageView
  expect(view.x + view.w).toBeCloseTo(1320)
  expect(view.y + view.h).toBeCloseTo(1320 * DEPTH_SCALE)
  expect(view.w / view.h).toBeCloseTo(1280 / 720)
})

test('keeps the last view while the surface has no size', () => {
  const camera = at(1280, 720)
  camera.resize(0, 0)
  expect(ground(camera, 1, 1).x).toBeCloseTo(640.3, 1)
})

test('moves along the on-screen diagonal at full speed', () => {
  const half = Math.SQRT1_2
  const move = at(1280, 720).screenDirectionToGround(half, half, { x: 0, z: 0 })
  expect(Math.hypot(move.x, move.z)).toBeCloseTo(1)
  expect(Math.atan2(-move.z * DEPTH_SCALE, move.x)).toBeCloseTo(Math.PI / 4)
})

test('keeps a gentle stick push gentle, and no push at zero', () => {
  const move = at(1280, 720).screenDirectionToGround(0, 0.5, { x: 0, z: 0 })
  expect(move.z).toBeCloseTo(-0.5)
  expect(at(1280, 720).screenDirectionToGround(0, 0, { x: 9, z: 9 })).toEqual({ x: 0, z: 0 })
})
