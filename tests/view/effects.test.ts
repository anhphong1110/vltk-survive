import { expect, test } from 'vitest'
import { ENEMIES } from '../../src/data/enemies'
import { SKILLS } from '../../src/data/skills'
import { viewRect, stepWorld, type SimEvent, type World } from '../../src/sim/world'
import { spawnTelegraph } from '../../src/sim/telegraphs'
import { COLORS, ELEMENT_COLORS } from '../../src/view/colors'
import { createEffects, type Effects } from '../../src/view/effects'
import { drawSkills } from '../../src/view/skills'
import { recordDraws, type Drawn } from '../art/recorder'
import { armedWorld, dummy } from '../sim/arena'
import { IDLE } from '../sim/setup'

const VIEW = { x: 0, y: 0, w: 640, h: 360 }
const HERO = { x: 0, y: 0 }
const WORST_CASE_LIMIT = 6500

function effectsFor(...events: SimEvent[]): Effects {
  const effects = createEffects()
  for (const event of events) effects.add(event, HERO)
  return effects
}

const drawn = (effects: Effects, reduceFlash = false) =>
  recordDraws((painter) => {
    effects.drawCorpses(painter, reduceFlash)
    effects.draw(painter, VIEW, reduceFlash)
    effects.drawHostile(painter, reduceFlash)
  })

const death = (kind: 'thoPhi' | 'traiChu'): SimEvent => ({ type: 'enemyDeath', x: 0, y: 0, kind, element: 'thuy' })

const shardSpread = (kind: 'thoPhi' | 'traiChu') => {
  const effects = effectsFor(death(kind))
  for (let step = 0; step < 30; step++) effects.tick()
  const shards = drawn(effects).filter(({ shape }) => shape.startsWith(`${kind}-shard-`))
  expect(shards.length).toBeGreaterThan(0)
  return Math.max(...shards.map(({ x }) => Math.abs(x)))
}

test('quái chết vỡ thành mảnh của chính loại đó, chớp sáng theo tùy chọn giảm chớp', () => {
  const flash = (reduceFlash: boolean) => drawn(effectsFor(death('traiChu')), reduceFlash).filter(({ shape }) => shape === 'glow')
  expect(drawn(effectsFor(death('traiChu'))).some(({ shape }) => shape.startsWith('traiChu-shard-'))).toBe(true)
  const full = flash(false)
  flash(true).forEach((one, index) => expect(one.alpha).toBeCloseTo(full[index].alpha * 0.35))
})

test('boss vỡ tung rộng hơn chum nhỏ', () => {
  expect(shardSpread('traiChu')).toBeGreaterThan(shardSpread('thoPhi') * 1.8)
})

test('nổ của địch vẽ đỏ ở lớp đòn địch, nổ của ta theo hành', () => {
  const blast = (hostile: boolean, skillId: string | null): SimEvent => ({
    type: 'explosion', x: 0, y: 0, radius: 60, skillId, level: 1, hostile,
  })
  const enemy = effectsFor(blast(true, null))
  expect(recordDraws((painter) => enemy.draw(painter, VIEW, false))).toHaveLength(0)
  const hostile = recordDraws((painter) => enemy.drawHostile(painter, false))
  expect(hostile.length).toBeGreaterThan(0)
  for (const one of hostile) expect(one.color).toBe(COLORS.danger)
  const hero = drawn(effectsFor(blast(false, null)))
  expect(hero.map(({ color }) => color)).toContain(ELEMENT_COLORS.hoa)
  expect(hero.map(({ color }) => color)).not.toContain(COLORS.danger)
})

test.each<[string, SimEvent]>([
  ['vệt chém', { type: 'lineStrike', x: 0, y: 0, angle: 0, length: 200 }],
  ['nổ địch', { type: 'explosion', x: 0, y: 0, radius: 60, skillId: null, level: 1, hostile: true }],
  ['đỡ đòn', { type: 'block', x: 0, y: 0, amount: 3, skillId: 'thietBich', level: 7, radius: 40 }],
  ['khiên cát', { type: 'shieldHit', x: 0, y: 0, amount: 3 }],
  ['hồi máu', { type: 'heal', x: 0, y: 0, amount: 3, skillId: 'linhMoc', level: 1 }],
  ['trúng đòn', { type: 'heroHit', x: 0, y: 0, amount: 3 }],
  ['bật buff', { type: 'buff', x: 0, y: 0, id: 'tuLoi' }],
  ['sét Dẫn Lôi', { type: 'skyBolt', x: 0, y: 0 }],
])('giảm chớp sáng làm tối %s', (_name, event) => {
  const total = (list: Drawn[]) => list.reduce((sum, { alpha }) => sum + alpha, 0)
  expect(total(drawn(effectsFor(event), true))).toBeLessThan(total(drawn(effectsFor(event))))
})

test.each([
  ['trái', -150, -1],
  ['phải', 150, 1],
])('báo vồ quay cùng hướng với báo đang đứng khi ở bên %s', (_side, dx, facing) => {
  const world = armedWorld({ skills: [['goiBao', 1]] })
  dummy(world, dx, 0)
  const effects = createEffects()
  let bite: SimEvent | undefined
  for (let step = 0; step < 300 && !bite; step++) {
    stepWorld(world, IDLE)
    bite = world.events.find((event) => event.type === 'attack')
  }
  effects.add(bite!, world.hero)
  const leopard = (list: Drawn[]) => list.find(({ shape }) => shape === 'leopard')!.width
  expect(Math.sign(leopard(recordDraws((painter) => drawSkills(painter, world, false))))).toBe(facing)
  expect(Math.sign(leopard(drawn(effects)))).toBe(facing)
})

test('đòn nổ có báo trước là nổ của địch', () => {
  const world = armedWorld()
  spawnTelegraph(world, { shape: 'circle', x: 0, y: 0, size: 40, duration: 0.7, damage: 5, attacker: dummy(world, 300, 0) })
  const events: SimEvent[] = []
  for (let step = 0; step < 50; step++) {
    stepWorld(world, IDLE)
    events.push(...world.events)
  }
  expect(events.find((event) => event.type === 'explosion')).toMatchObject({ hostile: true })
})

test('khi giảm hạt chỉ bớt mảnh vỡ và tia sét phụ, giữ tia chính và đòn địch', () => {
  const effects = effectsFor(
    death('thoPhi'),
    { type: 'cast', skillId: 'lienLoi', level: 10, x: 0, y: 0, radius: 170, points: [{ x: 80, y: 0 }, { x: 120, y: 40 }] },
    { type: 'explosion', x: 0, y: 0, radius: 60, skillId: null, level: 1, hostile: true },
  )
  effects.tick()
  const frame = (lean: boolean) => ({
    corpses: recordDraws((painter) => effects.drawCorpses(painter, false, lean)),
    skills: recordDraws((painter) => effects.draw(painter, VIEW, false, lean)),
    hostile: recordDraws((painter) => effects.drawHostile(painter, false)),
  })
  const full = frame(false)
  const lean = frame(true)
  const count = (list: Drawn[], wanted: string) => list.filter(({ shape }) => shape.startsWith(wanted)).length
  const boltCores = (list: Drawn[]) => list.filter(({ shape, width }) => shape === 'line' && width === 2.8).length

  expect(count(lean.corpses, 'thoPhi-shard-')).toBeLessThan(count(full.corpses, 'thoPhi-shard-'))
  expect(count(lean.corpses, 'thoPhi-shard-')).toBeGreaterThan(0)
  expect(lean.skills.length).toBeLessThan(full.skills.length / 2)
  expect(boltCores(lean.skills)).toBeGreaterThan(0)
  expect(lean.hostile).toEqual(full.hostile)
})

function crowd(world: World): void {
  while (world.enemies.length < 300) {
    const index = world.lastEnemyId
    const angle = index * 2.399
    const distance = 40 + ((index * 37) % 240)
    dummy(world, Math.cos(angle) * distance, Math.sin(angle) * distance, 60)
    world.enemies.at(-1)!.speed = ENEMIES.thoPhi.speed
  }
}

function worstFrame(skills: string[]): number {
  const world = armedWorld({ character: 'truongCo', skills: skills.map((id) => [id, 4]) })
  world.hero.maxHp = world.hero.hp = 1_000_000
  const effects = createEffects()
  let worst = 0
  for (let step = 0; step < 600; step++) {
    crowd(world)
    stepWorld(world, IDLE)
    effects.tick()
    for (const event of world.events) effects.add(event, world.hero)
    const frame = recordDraws((painter) => {
      effects.drawCorpses(painter, false)
      drawSkills(painter, world, false)
      effects.draw(painter, viewRect(world.hero), false)
      effects.drawHostile(painter, false)
    })
    worst = Math.max(worst, frame.length)
  }
  return worst
}

const HEAVY_SETS = [
  ['lienLoi', 'lacVuDao', 'thienHoa', 'thienKiep', 'vanDinh', 'ongDan'],
  ['lacVuDao', 'thienHoa', 'ongDan', 'vanDinh', 'thienKiep', 'kiemVu'],
  ['lacVuDao', 'lacVuDao', 'lacVuDao', 'lacVuDao', 'lacVuDao', 'lacVuDao'],
  ['ongDan', 'ongDan', 'ongDan', 'ongDan', 'ongDan', 'ongDan'],
  ['saBao', 'luuSa', 'hoaLo', 'thietBich', 'saNhan', 'thachTran'],
]

test('300 quái và sáu chiêu cấp 4 vẫn trong giới hạn lệnh vẽ', () => {
  const worst = HEAVY_SETS.map(worstFrame)
  console.info('worst draws per frame', worst.join(' '))
  expect(Math.max(...worst)).toBeLessThanOrEqual(WORST_CASE_LIMIT)
  expect(SKILLS.length).toBe(40)
})
