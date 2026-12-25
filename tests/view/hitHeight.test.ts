import type { Scene } from 'phaser'
import { describe, expect, test } from 'vitest'
import { BOLT } from '../../src/art/palette'
import { stepWorld, type SimEvent } from '../../src/sim/world'
import { createDamageNumbers } from '../../src/view/damageNumbers'
import { createEffects } from '../../src/view/effects'
import { heroFigure } from '../../src/view/sprites'
import { recordDraws, type Drawn } from '../art/recorder'
import { armedWorld, dummy } from '../sim/arena'
import { IDLE } from '../sim/setup'

const VIEW = { x: 0, y: 0, w: 640, h: 360 }
const HERO = { x: 0, y: 0 }
const TRUONG_CO = heroFigure('truongCo')
const BODIES = {
  thoPhi: { feet: 10, tall: 47 },
  soi: { feet: 7, tall: 26 },
  traiChu: { feet: 28, tall: 64 },
  hero: { feet: 9, tall: 48 },
}

type Body = keyof typeof BODIES

function expectChest(y: number, body: Body): void {
  const { feet, tall } = BODIES[body]
  const share = (feet - y) / tall
  expect(share, body).toBeGreaterThanOrEqual(0.6)
  expect(share, body).toBeLessThanOrEqual(0.72)
}

function drawn(event: SimEvent, steps = 0): Drawn[] {
  const effects = createEffects(TRUONG_CO)
  effects.add(event, HERO)
  for (let step = 0; step < steps; step++) effects.tick()
  return recordDraws((painter) => effects.draw(painter, VIEW, false))
}

const chain = (skillId: string, point: { x: number; y: number; kind?: 'thoPhi' | 'soi' | 'traiChu' }): SimEvent => ({
  type: 'cast', skillId, level: 1, x: 0, y: 0, radius: 170, points: [point],
})

const impactAt = (list: Drawn[], x: number) => list.find((one) => one.shape === 'glow' && one.color === BOLT.core && one.x === x)!
const originOf = (list: Drawn[]) => list.find((one) => one.shape === 'glow' && one.color === BOLT.glow && one.x === 0)!

describe.each(['thoPhi', 'soi', 'traiChu'] as const)('đòn trúng %s', (kind) => {
  test('sét đánh vào ngực, đi từ ngực nhân vật', () => {
    const list = drawn(chain('lienLoi', { x: 80, y: 0, kind }))
    expectChest(impactAt(list, 80).y, kind)
    expectChest(originOf(list).y, 'hero')
  })

  test('tia nảy và chỗ tóe nằm ở ngực', () => {
    const list = drawn(chain('vuDan', { x: 80, y: 0, kind }), 6)
    const [first] = list.filter(({ shape }) => shape === 'line')
    expectChest(first.ends![0].y, 'hero')
    expectChest(list.find((one) => one.shape === 'ring' && one.x === 80)!.y, kind)
  })

  test('sét Dẫn Lôi giáng từ trên xuống ngực', () => {
    const list = drawn({ type: 'skyBolt', x: 80, y: 0, kind }, 3)
    const impact = impactAt(list, 80)
    expectChest(impact.y, kind)
    expect(originOf(drawn({ type: 'skyBolt', x: 0, y: 0, kind }, 3)).y).toBeCloseTo(impact.y - 200)
  })
})

test('sét vào chỗ trống bay ngang tầm ngực nhân vật', () => {
  const list = drawn(chain('lienLoi', { x: 80, y: 0 }))
  expect(impactAt(list, 80).y).toBeCloseTo(originOf(list).y)
  expectChest(originOf(list).y, 'hero')
})

test('quái chết ngay vì tia sét thì tia vẫn dừng ở ngực nó, không tụt xuống', () => {
  const world = armedWorld({ character: 'truongCo', skills: [['lienLoi', 1]] })
  const victim = dummy(world, 80, 0, 1)
  const target = { x: victim.x, y: victim.y }
  const effects = createEffects(TRUONG_CO)
  let cast: SimEvent | undefined
  for (let step = 0; step < 300 && !cast; step++) {
    stepWorld(world, { ...IDLE, aim: target })
    cast = world.events.find((event) => event.type === 'cast')
  }
  for (const event of world.events) effects.add(event, world.hero)
  expect(world.events.some((event) => event.type === 'enemyDeath')).toBe(true)

  const impactY = () => impactAt(recordDraws((painter) => effects.draw(painter, VIEW, false)), target.x).y
  const first = impactY()
  stepWorld(world, IDLE)
  effects.tick()

  expect(world.enemies).toHaveLength(0)
  expect((target.y + BODIES.thoPhi.feet - first) / BODIES.thoPhi.tall).toBeGreaterThanOrEqual(0.6)
  expect(impactY()).toBe(first)
})

test('đòn nổ mặt đất vẫn đánh ở điểm dưới đất', () => {
  const list = drawn({ type: 'cast', skillId: 'thienKiep', level: 1, x: 0, y: 0, radius: 60, points: [{ x: 80, y: 0, kind: 'thoPhi' }] })
  expect(list.find((one) => one.shape === 'ring' && one.x === 80)!.y).toBe(0)
})

function numberAt(event: SimEvent): number {
  let y = Number.NaN
  const text = {
    setOrigin: () => text,
    setDepth: () => text,
    setVisible: () => text,
    setText: () => text,
    setColor: () => text,
    setAlpha: () => text,
    setPosition: (_x: number, at: number) => {
      y = at
      return text
    },
  }
  const scene = { scale: { width: 640 }, add: { text: () => text } } as unknown as Scene
  createDamageNumbers(scene, 0, TRUONG_CO).add(event)
  return y
}

const HALF_TEXT = 6

test.each<[Body, SimEvent]>([
  ['thoPhi', { type: 'enemyHit', x: 0, y: 0, amount: 5, crit: false, kind: 'thoPhi' }],
  ['soi', { type: 'enemyHit', x: 0, y: 0, amount: 5, crit: false, kind: 'soi' }],
  ['traiChu', { type: 'enemyHit', x: 0, y: 0, amount: 5, crit: true, kind: 'traiChu' }],
  ['hero', { type: 'heroHit', x: 0, y: 0, amount: 5 }],
  ['hero', { type: 'heal', x: 0, y: 0, amount: 5, skillId: 'linhMoc', level: 1 }],
  ['hero', { type: 'block', x: 0, y: 0, amount: 5, skillId: 'thietBich', level: 1, radius: 40 }],
])('số trên %s hiện phía trên đầu', (body, event) => {
  const headTop = BODIES[body].feet - BODIES[body].tall
  const y = numberAt(event)
  expect(y + HALF_TEXT).toBeLessThanOrEqual(headTop)
  expect(y).toBeGreaterThan(headTop - 16)
})
