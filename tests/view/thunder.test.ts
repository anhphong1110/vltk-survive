import type { Scene } from 'phaser'
import { describe, expect, test, vi } from 'vitest'
import { AURA_COLORS } from '../../src/art/effects/buffAura'
import { TRUONG_CO } from '../../src/art/figures/heroes/truongCo'
import { BOLT } from '../../src/art/palette'
import { CHARACTERS } from '../../src/data/characters'
import { gearById } from '../../src/data/gear'
import type { SkillRank } from '../../src/rules/form'
import type { Point } from '../../src/sim/arena'
import { spawnShot } from '../../src/sim/shots'
import { spawnTelegraph } from '../../src/sim/telegraphs'
import { stepWorld, type SimEvent, type World } from '../../src/sim/world'
import { createBattleView } from '../../src/view/battleView'
import { COLORS } from '../../src/view/colors'
import { createEffects } from '../../src/view/effects'
import { recordDraws, type Drawn } from '../art/recorder'
import { armedWorld, dummy, surround } from '../sim/arena'
import { IDLE } from '../sim/setup'
import { layoutScene } from './layoutScene'

vi.mock('phaser', () => ({ BlendModes: {} }))

const VIEW = { x: 0, y: 0, w: 640, h: 360 }
const GEAR_RANGE = 100 + gearById('nonNgamXa').modifiers.range! + gearById('chuongGioDong').modifiers.range!

type CastEvent = Extract<SimEvent, { type: 'cast' }>

function castOnce(world: World, aim: Point | null = null): SimEvent[] {
  const events: SimEvent[] = []
  for (let step = 0; step < 10; step++) {
    stepWorld(world, { ...IDLE, aim })
    events.push(...world.events)
    if (events.some(({ type }) => type === 'cast') && !world.blasts.length) return events
  }
  throw new Error('no cast')
}

function play(events: SimEvent[], hero: Point, after: (drawn: Drawn[], age: number) => void): void {
  const effects = createEffects(TRUONG_CO)
  for (const event of events) if (event.type === 'cast' || event.type === 'explosion') effects.add(event, hero)
  for (let step = 0; step < 27; step++) {
    after(recordDraws((painter) => effects.draw(painter, VIEW, false)), step / 60)
    effects.tick()
  }
}

interface Circle extends Point {
  radius: number
}

const SLACK = 1.05
const AIRBORNE = 0.25

function halfExtents({ width, height, angle = 0 }: Drawn): Point {
  const cos = Math.abs(Math.cos(angle))
  const sin = Math.abs(Math.sin(angle))
  return { x: (width * cos + height * sin) / 2, y: (width * sin + height * cos) / 2 }
}

function onGround({ x, y, width, height, ends }: Drawn, circle: Circle): boolean {
  const limit = circle.radius * SLACK
  if (ends) return ends.every((end) => Math.hypot(end.x - circle.x, end.y - circle.y) <= limit)
  return Math.hypot(x - circle.x, y - circle.y) + Math.max(width, height) / 2 <= limit
}

function inAir(one: Drawn, circle: Circle): boolean {
  const limit = circle.radius * SLACK
  if (one.ends) return one.ends.every((end) => Math.abs(end.x - circle.x) <= limit && end.y - circle.y <= limit)
  const half = halfExtents(one)
  return Math.abs(one.x - circle.x) + half.x <= limit && one.y + half.y - circle.y <= limit
}

describe.each([
  ['loiTrong', 100],
  ['loiTrong', GEAR_RANGE],
  ['tranPhu', GEAR_RANGE],
  ['thienKiep', GEAR_RANGE],
])('%s với tầm %i', (skillId, range) => {
  test.each([1, 4, 7, 10])('hiệu ứng nằm trong tầm đánh thật của chiêu cấp %i', (level) => {
    const world = armedWorld({ character: 'truongCo', skills: [[skillId, level]] })
    world.build.stats.range = range
    surround(world, 6)
    const events = castOnce(world, { x: world.hero.x + 100, y: world.hero.y })
    const casts = events.filter((event): event is CastEvent => event.type === 'cast')
    const circles = casts.flatMap(({ points, radius }) => points.map(({ x, y }) => ({ x, y, radius })))
    for (const event of events) if (event.type === 'explosion') circles.push(event)
    let widest = 0
    play(events, world.hero, (drawn, age) => {
      for (const one of drawn) {
        const fits = circles.some((circle) => onGround(one, circle) || (age < AIRBORNE && inAir(one, circle)))
        expect(fits, `${one.shape} ${Math.round(one.x)},${Math.round(one.y)} ${Math.round(one.width)} tuổi ${age.toFixed(2)}`).toBe(true)
        if (one.shape === 'ring' || one.shape === 'halo') widest = Math.max(widest, one.width / 2)
      }
    })
    expect(widest).toBeGreaterThanOrEqual(casts[0].radius * 0.85)
  })
})

describe.each([1, 10] as SkillRank[])('Liên Lôi cấp %i', (level) => {
  test.each([
    ['trái', -100, 0],
    ['lên', 0, -100],
    ['xuống phải', 60, 80],
  ])('đánh vào khoảng không: tia sét đi đúng hướng ngắm (%s), không quá tầm', (_name, dx, dy) => {
    const world = armedWorld({ character: 'truongCo', skills: [['lienLoi', level]] })
    world.build.stats.range = GEAR_RANGE
    const events = castOnce(world, { x: world.hero.x + dx, y: world.hero.y + dy })
    const cast = events.find((event): event is CastEvent => event.type === 'cast')!
    let origin: Point | undefined
    let tip = 0
    play(events, world.hero, (drawn) => {
      origin ??= drawn.find((one) => one.shape === 'glow' && one.color === BOLT.glow)
      const from = { x: origin!.x, y: origin!.y, radius: cast.radius }
      for (const one of drawn) {
        expect(onGround(one, from), one.shape).toBe(true)
        if (one.color !== BOLT.core) continue
        for (const end of one.ends ?? []) {
          const reach = Math.hypot(end.x - from.x, end.y - from.y)
          const along = ((end.x - from.x) * dx + (end.y - from.y) * dy) / Math.hypot(dx, dy)
          if (reach > cast.radius * 0.6) expect(along / reach).toBeGreaterThan(0.85)
          tip = Math.max(tip, along)
        }
      }
    })
    expect(tip).toBeGreaterThanOrEqual(cast.radius * 0.95)
  })
})

interface Placed {
  depth: number
  texture: string
  tint: number
  alpha: number
  visible: boolean
}

function battle() {
  const images: Placed[] = []
  const { parts: scene } = layoutScene()
  Object.assign(scene.add, {
    image: (_x: number, _y: number, texture: string) => {
      const placed: Placed = { depth: 0, texture, tint: 0xffffff, alpha: 1, visible: true }
      images.push(placed)
      const image: unknown = new Proxy(placed, {
        get: (_target, property) => (value: never) => {
          if (property === 'setDepth') placed.depth = value
          if (property === 'setTexture') placed.texture = value
          if (property === 'setTint') placed.tint = value
          if (property === 'setAlpha') placed.alpha = value
          if (property === 'setVisible') placed.visible = value
          return image
        },
      })
      return image
    },
  })
  const view = createBattleView(scene as unknown as Scene, CHARACTERS.find(({ id }) => id === 'truongCo')!)
  return { view, shown: () => images.filter(({ visible }) => visible) }
}

function thunderFrame(crowd: number): Placed[] {
  const world = armedWorld({ character: 'truongCo', skills: [['loiTrong', 4]] })
  for (let index = 0; index < crowd; index++) dummy(world, 300, index % 100)
  const attacker = dummy(world, 300, 0)
  spawnTelegraph(world, { shape: 'circle', x: world.hero.x, y: world.hero.y, size: 40, duration: 5, damage: 5, attacker })
  spawnShot(world, {
    owner: 'enemy', x: world.hero.x + 30, y: world.hero.y, vx: 0, vy: 0, radius: 6,
    damage: 1, scale: 1, skill: null, cast: null, remaining: 5, pierce: 0,
  })
  world.buffs[0] = { id: 'trongTran', level: 1, remaining: 5, cooldown: 5 }
  const { view, shown } = battle()
  stepWorld(world, IDLE)
  view.step(world)
  view.draw(world, null, false)
  return shown()
}

test('vùng báo đòn và đạn địch có độ sâu cao hơn chiêu người chơi', () => {
  const images = thunderFrame(0)
  const depths = (tint: number) => images.filter((image) => image.tint === tint).map(({ depth }) => depth)
  const player = Math.max(...depths(BOLT.mid), ...depths(BOLT.core), ...depths(BOLT.glow))
  expect(player).toBeGreaterThan(0)
  expect(Math.min(...depths(COLORS.danger))).toBeGreaterThan(player)
  expect(depths(COLORS.black).some((depth) => depth > player)).toBe(true)
})

test('vòng buff đang bật nằm dưới nhân vật', () => {
  const images = thunderFrame(0)
  const aura = images.filter(({ tint }) => tint === AURA_COLORS.trongTran)
  const hero = images.find(({ texture }) => texture === 'truongCo')!
  expect(aura.length).toBeGreaterThan(0)
  for (const image of aura) expect(image.depth).toBeLessThan(hero.depth)
})

test('quái đông thì chiêu trên sân mờ đi còn 60%', () => {
  const brightest = (images: Placed[]) =>
    Math.max(...images.filter(({ tint }) => tint === BOLT.core).map(({ alpha }) => alpha))
  const full = brightest(thunderFrame(0))
  expect(full).toBeGreaterThan(0)
  expect(brightest(thunderFrame(200))).toBeCloseTo(full * 0.6)
})
