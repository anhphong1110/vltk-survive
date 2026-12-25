import type { Scene } from 'phaser'
import { describe, expect, test } from 'vitest'
import { bakeFigure, figureFrames } from '../../src/art/figures/bake'
import { HERO_FIGURES } from '../../src/art/figures'
import { poseOf, type Pose } from '../../src/art/figures/pose'
import { MOTION_FRAMES, type FrameKey, type Look } from '../../src/art/figures/types'
import { STAGE } from '../../src/data/stage'
import { FRONT_TURN, heroFrame, heroMotion, heroTurn } from '../../src/view/sprites'
import { boundsOf, recordPen, visibleSamples, type Mark } from './penRecorder'

const figure = HERO_FIGURES.truongCo!
const TIERS = [0, 1, 2, 3] as const
const look = (tier: Look['tier']): Look => ({ accent: '#d99a2b', tier })
const paint = (frame: FrameKey, tier: Look['tier'] = 0) => recordPen((pen) => figure.paint(pen, frame, look(tier)))

test('mọi nhân vật chơi được trong bản thử đều có hình', () => {
  for (const id of STAGE.characters) expect(HERO_FIGURES[id], id).toBeDefined()
})

test('mọi khung hình của Trương Cổ có nét vẽ, không NaN, nằm trong khung 56x64', () => {
  expect([figure.width, figure.height]).toEqual([56, 64])
  const frames = figureFrames(figure)
  expect(frames).toHaveLength(48)
  for (const frame of frames) {
    for (const tier of TIERS) {
      const marks = paint(frame, tier)
      expect(marks.length, frame).toBeGreaterThan(30)
      const points = marks.flatMap((mark) => mark.points)
      expect(points.every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y)), frame).toBe(true)
      const { left, right, top, bottom } = boundsOf(marks)
      expect(Math.min(left, top), frame).toBeGreaterThanOrEqual(0)
      expect(right, frame).toBeLessThanOrEqual(figure.width)
      expect(bottom, frame).toBeLessThanOrEqual(figure.height)
    }
  }
})

test('người cao từ 5.5 đến 6.5 lần đầu', () => {
  const marks = paint('idle-front/0')
  const skull = marks.filter((mark) => mark.kind === 'fill' && mark.style.startsWith('linear') && mark.style.includes('#f2c79f'))
  expect(skull).toHaveLength(1)
  const head = boundsOf(skull)
  const body = boundsOf(marks)
  const height = body.bottom - body.top
  expect(height).toBeGreaterThan(45)
  expect(height).toBeLessThan(51)
  expect(height / (head.bottom - head.top)).toBeGreaterThanOrEqual(5.5)
  expect(height / (head.bottom - head.top)).toBeLessThanOrEqual(6.5)
})

const joints = ({ front, back, frontArm, backArm }: Pose) =>
  [front, back, frontArm, backArm].flatMap(({ upper, lower }) => [upper, lower])

test('chạy: khung 0 và 4 đối chân, khung cuối nối được khung đầu', () => {
  const run = Array.from({ length: MOTION_FRAMES.run }, (_, index) => poseOf('run', index))
  expect(run[0].front.upper).not.toBeCloseTo(run[0].back.upper)
  expect(joints({ ...run[0], front: run[0].back, back: run[0].front }).slice(0, 4)).toEqual(
    joints(run[4]).slice(0, 4).map((angle) => expect.closeTo(angle)),
  )
  const jumps = run.map((pose, index) => {
    const next = joints(run[(index + 1) % run.length])
    return Math.max(...joints(pose).map((angle, joint) => Math.abs(next[joint] - angle)))
  })
  expect(jumps.at(-1)).toBeLessThanOrEqual(Math.max(...jumps.slice(0, -1)) + 1e-9)
  expect(new Set(figureFrames(figure).filter((frame) => frame.startsWith('run-front')).map((frame) => JSON.stringify(paint(frame)))).size).toBe(8)
})

const SKIN = ['#f2c79f', '#c98f68']
const TRIM = '#f0d79a'
const SASH = '#3450ad'
const BOOTS = '#2c2029'
const TROUSERS = '#4a3640'
const FACE_INK = '#1c1218'
const MALLET_HEAD = '#b8452c'
const DRUM = ['#ead9ae', '#a5341f', '#6e3b1c']
const FEET_BELOW_HERO = 9

const fills = (marks: Mark[], style: string) => marks.filter((mark) => mark.kind === 'fill' && mark.style === style)
const middle = (mark: Mark) => {
  const { left, right, top, bottom } = boundsOf([mark])
  return { x: (left + right) / 2, y: (top + bottom) / 2 }
}
const gradients = (marks: Mark[], color: string) =>
  marks.filter((mark) => mark.kind === 'fill' && mark.style.startsWith('linear') && mark.style.includes(color))
const shown = (frame: FrameKey) => visibleSamples(paint(frame), figure.width, figure.height)
const differing = <T>(one: T[], other: T[]) => one.filter((value, index) => value !== other[index]).length

describe.each(figureFrames(figure))('khung %s', (frame) => {
  const marks = paint(frame)

  test('hai bàn tay nối vào cổ tay áo', () => {
    const hands = SKIN.flatMap((skin) => fills(marks, skin).filter((mark) => mark.round))
    const cuffs = fills(marks, TRIM).filter((mark) => !mark.round)
    expect([hands.length, cuffs.length]).toEqual([2, 2])
    for (const hand of hands) {
      const gaps = cuffs.map((cuff) => Math.hypot(middle(hand).x - middle(cuff).x, middle(hand).y - middle(cuff).y))
      expect(Math.min(...gaps)).toBeLessThan(2.5)
    }
  })

  test('đầu nằm trên thân, hông nằm dưới đai', () => {
    const [skull] = gradients(marks, '#f2c79f')
    const [, torso] = gradients(marks, '#b8452c')
    const body = boundsOf([torso])
    expect(middle(skull).x).toBeGreaterThan(body.left)
    expect(middle(skull).x).toBeLessThan(body.right)
    expect(boundsOf([skull]).bottom).toBeGreaterThan(body.top - 1)
    expect(boundsOf([skull]).bottom).toBeLessThan(body.top + 4)
    if (frame.startsWith('idle') || frame.startsWith('cast')) expect(Math.abs(middle(skull).x - middle(torso).x)).toBeLessThan(3.5)
    const hips = fills(marks, TROUSERS).map((leg) => (leg.points[0].x + leg.points.at(-2)!.x) / 2)
    expect(hips).toHaveLength(2)
    expect(Math.abs((hips[0] + hips[1]) / 2 - middle(fills(marks, SASH)[0]).x)).toBeLessThan(2)
  })

  test('mặt chỉ hiện khi nhìn từ trước', () => {
    const face = marks.filter((mark) => mark.style === FACE_INK)
    if (frame.includes('front')) expect(face.length).toBeGreaterThan(0)
    else expect(face).toHaveLength(0)
  })

  test('trống và đầu dùi lộ rõ, dùi nằm trên bàn tay', () => {
    const visible = shown(frame)
    expect(visible.filter((mark) => mark && DRUM.includes(mark.style)).length).toBeGreaterThan(200)
    const head = (mark: Mark) => mark.round && mark.style === MALLET_HEAD
    expect(visible.filter((mark) => mark && head(mark)).length).toBeGreaterThan(4)
    const order = paint(frame)
    expect(order.findIndex(head)).toBeGreaterThan(order.findIndex((mark) => mark.round && mark.style === SKIN[1]))
  })
})

test.each(figureFrames(figure).filter((frame) => /^(idle|cast)-/.test(frame)))('%s đứng đúng mặt đất', (frame) => {
  const boots = fills(paint(frame), BOOTS)
  expect(boots).toHaveLength(2)
  for (const boot of boots) expect(boundsOf([boot]).bottom).toBeCloseTo(figure.originY * figure.height + FEET_BELOW_HERO, 0)
  if (!frame.startsWith('idle')) return
  const { left, right } = boundsOf(boots)
  expect((left + right) / 2).toBeCloseTo(figure.width / 2, 0)
})

test('trước, sau và hai phía trái phải nhìn khác nhau, sau lưng thấy trống nhiều hơn', () => {
  const [front, back] = (['idle-front/0', 'idle-back/0'] as const).map(shown)
  const styles = (samples: typeof front) => samples.map((mark) => mark?.style)
  const columns = front.length / figure.height / 3
  const mirrored = (samples: typeof front) =>
    styles(samples).map((_, index) => styles(samples)[index - (index % columns) + columns - 1 - (index % columns)])
  const painted = front.filter(Boolean).length
  for (const other of [styles(back), mirrored(front), mirrored(back)]) expect(differing(styles(front), other)).toBeGreaterThan(painted * 0.2)
  const bronze = (samples: typeof front) => samples.filter((mark) => mark && DRUM.includes(mark.style)).length
  expect(bronze(back)).toBeGreaterThan(bronze(front) * 1.5)
})

test('vừa chạy vừa ra chiêu: chân và thân như khung chạy, tay như khung ra chiêu', () => {
  for (let index = 0; index < MOTION_FRAMES.run; index++) {
    const { frontArm, backArm } = poseOf('cast', 2)
    expect(poseOf('runCast', index)).toEqual({ ...poseOf('run', index), frontArm, backArm })
  }
  for (const time of [0, 0.3, 1.234]) {
    const at = (motion: 'run' | 'runCast') => heroFrame(FRONT_TURN, motion, time).frame.split('/')[1]
    expect(at('runCast')).toBe(at('run'))
  }
})

test('hướng: ngắm lên là back, còn lại front; ngắm trái thì lật', () => {
  const at = (x: number, y: number) => {
    const { frame, flip } = heroFrame(heroTurn({ x, y }, FRONT_TURN), 'idle', 0)
    return [frame, flip]
  }
  expect(at(0, -1)).toEqual(['idle-back/0', false])
  expect(at(0, 1)).toEqual(['idle-front/0', false])
  expect(at(1, 0)).toEqual(['idle-front/0', false])
  expect(at(-1, 0)).toEqual(['idle-front/0', true])
  expect(at(-0.6, -0.8)).toEqual(['idle-back/0', true])
  expect(at(0.8, -0.6)).toEqual(['idle-front/0', false])
})

test('quanh đường dọc và đường chéo 45 độ thì giữ hướng cũ', () => {
  const toward = (degrees: number) => ({ x: Math.cos((degrees * Math.PI) / 180), y: Math.sin((degrees * Math.PI) / 180) })
  const turns = (angles: number[]) => {
    let turn = FRONT_TURN
    return angles.map((angle) => (turn = heroTurn(toward(angle), turn)))
  }
  expect(turns([-110, -88, -92, -88]).map(({ flip }) => flip)).toEqual([true, true, true, true])
  expect(turns([-70, -92, -88]).map(({ flip }) => flip)).toEqual([false, false, false])
  expect(turns([-60, -44, -46, -44, -46]).map(({ facing }) => facing)).toEqual(['back', 'back', 'back', 'back', 'back'])
  expect(turns([-30, -46, -44, -46]).map(({ facing }) => facing)).toEqual(['front', 'front', 'front', 'front'])
  expect(turns([-60, -20, -110, -60]).map(({ facing, flip }) => [facing, flip])).toEqual([
    ['back', false],
    ['front', false],
    ['back', true],
    ['back', false],
  ])
})

test('đang chạy mà vừa ra chiêu trong 0.2 giây thì dùng khung runCast, đứng yên thì cast', () => {
  const running = { dashing: false, moving: true }
  expect(heroMotion({ ...running, sinceCast: 0 })).toBe('runCast')
  expect(heroMotion({ ...running, sinceCast: 0.19 })).toBe('runCast')
  expect(heroMotion({ dashing: false, moving: false, sinceCast: 0.19 })).toBe('cast')
  expect(heroMotion({ ...running, sinceCast: 0.2 })).toBe('run')
  expect(heroMotion({ dashing: true, moving: true, sinceCast: 0 })).toBe('dash')
  expect(heroMotion({ dashing: false, moving: false, sinceCast: 9 })).toBe('idle')
  expect([0, 0.07, 0.14, 0.199].map((time) => heroFrame(FRONT_TURN, 'cast', time).frame)).toEqual(
    ['cast-front/0', 'cast-front/1', 'cast-front/2', 'cast-front/2'],
  )
})

test('bậc vũ khí 0-3 cho bốn màu cán khác nhau, hình khối giữ nguyên', () => {
  const solid = TIERS.map((tier) => paint('idle-front/0', tier).filter((mark) => !mark.style.startsWith('radial')))
  for (const marks of solid) expect(marks.map((mark) => mark.points)).toEqual(solid[0].map((mark) => mark.points))
  const shaft = solid[0].findIndex((mark, index) => mark.style !== solid[1][index].style)
  expect(solid.map((marks) => marks[shaft].style)).toEqual(['#d3a254', '#c9ced6', '#5fa8ff', '#ffc24a'])
  const glows = TIERS.map((tier) => paint('idle-front/0', tier).some((mark) => mark.style.startsWith('radial')))
  expect(glows).toEqual([false, false, true, true])
})

describe('nướng hình', () => {
  function textureScene() {
    const made: { frames: { x: number; y: number; w: number; h: number }[]; width: number; height: number }[] = []
    const removed: string[] = []
    let current: { customData: object } | null = null
    const context: CanvasRenderingContext2D = new Proxy({} as CanvasRenderingContext2D, {
      get: () => () => ({ addColorStop: () => {} }),
      set: () => true,
    })
    const textures = {
      exists: () => current !== null,
      get: () => current!,
      remove: (key: string) => {
        removed.push(key)
        current = null
      },
      createCanvas: (_key: string, width: number, height: number) => {
        const sheet = { frames: [] as { x: number; y: number; w: number; h: number }[], width, height }
        made.push(sheet)
        current = {
          customData: {},
          context,
          add: (_name: string, _source: number, x: number, y: number, w: number, h: number) => sheet.frames.push({ x, y, w, h }),
          refresh: () => {},
        } as { customData: object }
        return current
      },
    }
    return { scene: { textures } as unknown as Scene, made, removed }
  }

  test('chỉ nướng lại khi ngoại hình đổi, và bỏ ảnh cũ', () => {
    const { scene, made, removed } = textureScene()
    bakeFigure(scene, 'truongCo', figure, look(0))
    bakeFigure(scene, 'truongCo', figure, look(0))
    expect([made.length, removed.length]).toEqual([1, 0])
    bakeFigure(scene, 'truongCo', figure, look(2))
    expect([made.length, removed]).toEqual([2, ['truongCo']])
  })

  test('các khung cách nhau để lọc tuyến tính không lem', () => {
    const { scene, made } = textureScene()
    bakeFigure(scene, 'truongCo', figure, look(0))
    const [{ frames, width, height }] = made
    expect(frames).toHaveLength(48)
    for (const [index, a] of frames.entries()) {
      expect(a.x >= 2 && a.y >= 2 && a.x + a.w <= width - 2 && a.y + a.h <= height - 2).toBe(true)
      for (const b of frames.slice(index + 1)) {
        expect(Math.max(b.x - a.x - a.w, a.x - b.x - b.w, b.y - a.y - a.h, a.y - b.y - b.h)).toBeGreaterThanOrEqual(2)
      }
    }
  })
})
