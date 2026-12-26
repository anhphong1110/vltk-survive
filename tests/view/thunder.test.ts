import type { Scene } from 'phaser'
import { describe, expect, test, vi } from 'vitest'
import frames from '../../public/assets/art/hero/frames.json'
import { AURA_COLORS } from '../../src/art/effects/buffAura'
import { useHeroFrames } from '../../src/art/figures/hero'
import { BOLT } from '../../src/art/palette'
import { CHARACTERS } from '../../src/data/characters'
import { gearById } from '../../src/data/gear'
import { skillById } from '../../src/data/skills'
import { chestLift } from '../../src/view/anchors'
import { foeFigure, heroFigure } from '../../src/view/sprites'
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

useHeroFrames(frames)

const VIEW = { x: 0, y: 0, w: 640, h: 360 }
const TRUONG_CO = heroFigure('truongCo')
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
  const shown = ['cast', 'explosion', 'skyBolt']
  for (const event of events) if (shown.includes(event.type)) effects.add(event, hero)
  for (let step = 0; step < 27; step++) {
    after(recordDraws((painter) => effects.draw(painter, VIEW, false)), step / 60)
    effects.tick()
  }
}

interface Circle extends Point {
  radius: number
}

const SLACK = 1.05
const FALL = 0.05
const AREA_SHAPES = ['ring', 'halo', 'disc']

interface Airborne {
  until: number
  shapes: (one: Drawn) => boolean
}

const AIRBORNE: Partial<Record<string, Airborne>> = {
  tranPhu: { until: FALL, shapes: ({ shape, color }) => shape === 'talisman' || (shape === 'diamond' && color === BOLT.core) },
  thienKiep: { until: 0.16, shapes: ({ shape }) => shape === 'line' || shape === 'soft' },
}

const centred = (one: Drawn, { x, y, radius }: Circle) =>
  Math.hypot(one.x - x, one.y - y) < 1 && Math.max(one.width, one.height) / 2 <= radius * SLACK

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
        const air = AIRBORNE[skillId]
        const flying = air !== undefined && age < air.until && air.shapes(one)
        const fits = circles.some((circle) =>
          AREA_SHAPES.includes(one.shape) ? centred(one, circle) : onGround(one, circle) || (flying && inAir(one, circle)),
        )
        expect(fits, `${one.shape} ${Math.round(one.x)},${Math.round(one.y)} ${Math.round(one.width)} tuổi ${age.toFixed(2)}`).toBe(true)
        if (one.shape === 'ring' || one.shape === 'halo') widest = Math.max(widest, one.width / 2)
      }
    })
    expect(widest).toBeGreaterThanOrEqual(casts[0].radius * 0.85)
  })
})

describe.each([1, 10] as SkillRank[])('Thiên Tế Tấn Lôi cấp %i', (level) => {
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

test('Thiên Lôi Chấn Nhạc cấp 10: bùa rơi xong rồi mọi hình nổ mới hiện', () => {
  const world = armedWorld({ character: 'truongCo', skills: [['tranPhu', 10]] })
  world.build.perks = { danLoi: 5 }
  surround(world, 6)
  const events = castOnce(world)
  for (const type of ['cast', 'explosion', 'skyBolt']) expect(events.map((event) => event.type)).toContain(type)
  const points = events.find((event): event is CastEvent => event.type === 'cast')!.points.length
  let landed = Infinity
  play(events, world.hero, (drawn, age) => {
    if (drawn.some(({ shape }) => ['glow', 'disc', 'line', 'soft'].includes(shape))) landed = Math.min(landed, age)
    if (age === 0) expect(drawn.map(({ shape }) => shape)).toContain('talisman')
    if (age < landed) expect(drawn.filter(({ shape }) => shape === 'ring')).toHaveLength(2 * points)
  })
  expect(landed).toBeGreaterThan(0.02)
  expect(landed).toBeLessThanOrEqual(FALL + 1e-9)
})

describe.each([1, 10] as SkillRank[])('Thiên Tế Tấn Lôi cấp %i trúng ở rìa tầm', (level) => {
  test.each([
    ['phải', 1, 0],
    ['chéo lên', 0.6, -0.8],
  ])('quầng, nhánh, tia lửa không quá tầm cộng vùng quanh thân trúng đòn (%s)', (_name, dx, dy) => {
    const world = armedWorld({ character: 'truongCo', skills: [['lienLoi', level]] })
    world.build.stats.range = GEAR_RANGE
    const hop = (world.build.stats.range / 100) * skillById('lienLoi').levels[level - 1].radius
    const enemy = dummy(world, dx * hop * 0.95, dy * hop * 0.95)
    const events = castOnce(world, { x: enemy.x, y: enemy.y })
    const cast = events.find((event): event is CastEvent => event.type === 'cast')!
    expect(cast.points[0].kind).toBeDefined()
    const chest = { x: enemy.x, y: enemy.y - chestLift(foeFigure(enemy.kind)) }
    const bursts = events.filter((event) => event.type === 'explosion')
    const body = { ...chest, radius: bursts[0]?.radius ?? enemy.radius }
    let origin: Point | undefined
    let lit = 0
    play(events, world.hero, (drawn) => {
      origin ??= drawn.find((one) => one.shape === 'glow' && one.color === BOLT.glow)
      const circles = [{ x: origin!.x, y: origin!.y, radius: cast.radius }, body, ...bursts]
      for (const one of drawn) {
        if (one.shape === 'square') continue
        const sky = level === 10 && (one.shape === 'line' || one.shape === 'soft') && inAir(one, body)
        expect(sky || circles.some((circle) => onGround(one, circle)), `${one.shape} ${Math.round(one.x)},${Math.round(one.y)} ${Math.round(one.width)}`).toBe(true)
        if (one.shape === 'glow' && Math.hypot(one.x - chest.x, one.y - chest.y) < 1) lit++
      }
    })
    expect(lit).toBeGreaterThan(0)
  })
})

test('hạt của một hiệu ứng giữ nguyên từ lúc bắt đầu', () => {
  const world = armedWorld({ character: 'truongCo', skills: [['loiTrong', 10]] })
  const events = castOnce(world)
  const effects = createEffects(TRUONG_CO)
  const add = () => {
    for (const event of events) if (event.type === 'cast') effects.add(event, world.hero)
  }
  const draw = (particles: number) => recordDraws((painter) => effects.draw(painter, VIEW, false, false, particles))
  add()
  const started = draw(1)
  expect(draw(0.5)).toEqual(started)
  const late = createEffects(TRUONG_CO)
  for (const event of events) if (event.type === 'cast') late.add(event, world.hero)
  expect(recordDraws((painter) => late.draw(painter, VIEW, false, false, 0.5)).length).toBeLessThan(started.length)
})

interface Placed {
  depth: number
  texture: string
  tint: number
  alpha: number
  visible: boolean
}

function battle(reduceFlash = false) {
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
  const view = createBattleView(scene as unknown as Scene, CHARACTERS.find(({ id }) => id === 'truongCo')!, {
    comfort: () => ({ reduceFlash, screenShake: false }),
  })
  return { view, shown: () => images.filter(({ visible }) => visible) }
}

function crowdAround(world: World, size: number): void {
  for (let index = 0; index < size; index++) dummy(world, 300, index % 100)
}

function thunderFrame(crowd: number, { lean = false, reduceFlash = false } = {}): Placed[] {
  const world = armedWorld({ character: 'truongCo', skills: [['loiTrong', 4]] })
  crowdAround(world, crowd)
  const attacker = dummy(world, 300, 0)
  spawnTelegraph(world, { shape: 'circle', x: world.hero.x, y: world.hero.y, size: 40, duration: 5, damage: 5, attacker })
  spawnShot(world, {
    owner: 'enemy', x: world.hero.x + 30, y: world.hero.y, vx: 0, vy: 0, radius: 6,
    damage: 1, scale: 1, skill: null, cast: null, remaining: 5, pierce: 0,
  })
  world.buffs[0] = { id: 'trongTran', level: 1, remaining: 5, cooldown: 5 }
  const { view, shown } = battle(reduceFlash)
  stepWorld(world, IDLE)
  view.step(world)
  view.draw(world, null, lean)
  return shown()
}

const tinted = (images: Placed[], color: number) => images.filter(({ tint }) => tint === color)
const brightest = (images: Placed[], color: number) => Math.max(...tinted(images, color).map(({ alpha }) => alpha))

test('quái đông thì chiêu ít hạt hơn', () => {
  expect(tinted(thunderFrame(200), BOLT.core).length).toBeLessThan(tinted(thunderFrame(0), BOLT.core).length)
})

test('máy chậm thì chiêu mờ và ít hạt', () => {
  const full = thunderFrame(0)
  const slow = thunderFrame(0, { lean: true })
  expect(brightest(slow, BOLT.core)).toBeCloseTo(brightest(full, BOLT.core) * 0.6)
  expect(tinted(slow, BOLT.core).length).toBeLessThan(tinted(full, BOLT.core).length)
})

test('giảm chớp sáng làm mờ vòng buff', () => {
  const full = brightest(thunderFrame(0), AURA_COLORS.trongTran)
  expect(brightest(thunderFrame(0, { reduceFlash: true }), AURA_COLORS.trongTran)).toBeLessThanOrEqual(full * 0.35 + 1e-9)
})

test('quái đông thì vòng buff cũng mờ và ít dấu', () => {
  const full = tinted(thunderFrame(0), AURA_COLORS.trongTran)
  const crowded = tinted(thunderFrame(200), AURA_COLORS.trongTran)
  expect(crowded.length).toBeLessThan(full.length)
  expect(Math.max(...crowded.map(({ alpha }) => alpha))).toBeLessThanOrEqual(0.6)
})

test('quái kéo tới thì độ sáng giảm dần, không đổi ngay trong một khung', () => {
  const world = armedWorld({ character: 'truongCo' })
  world.buffs[0] = { id: 'trongTran', level: 1, remaining: 60, cooldown: 60 }
  const { view, shown } = battle()
  const alphaAfter = (seconds: number) => {
    world.time += seconds
    view.draw(world, null, false)
    return brightest(shown().filter(({ texture }) => texture === 'halo'), AURA_COLORS.trongTran)
  }
  const full = alphaAfter(0)
  crowdAround(world, 200)
  const next = alphaAfter(1 / 60)
  expect(next).toBeLessThan(full)
  expect(next).toBeGreaterThan(full * 0.9)
  expect(alphaAfter(3)).toBeCloseTo(full * 0.6)
})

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
  const hero = images.filter(({ texture }) => texture.startsWith('hero/'))
  expect(hero.length).toBeGreaterThan(0)
  expect(aura.length).toBeGreaterThan(0)
  for (const image of aura) expect(image.depth).toBeLessThan(Math.min(...hero.map(({ depth }) => depth)))
})

test('quái đông thì chiêu trên sân mờ đi còn 60%', () => {
  const full = brightest(thunderFrame(0), BOLT.core)
  expect(full).toBeGreaterThan(0)
  expect(brightest(thunderFrame(200), BOLT.core)).toBeCloseTo(full * 0.6)
})
