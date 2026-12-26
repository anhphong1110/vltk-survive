import { expect, test } from 'vitest'
import { characterById } from '../../src/data/characters'
import type { Ally } from '../../src/sim/allies'
import type { Enemy, World } from '../../src/sim/world'
import { drawAllies, drawEnemies, drawHero, drawShadows } from '../../src/view/actors'
import { foeFigure } from '../../src/view/sprites'
import { armedWorld } from '../sim/arena'
import { recordPainter } from './painter'

const enemy = (over: Partial<Enemy>) =>
  ({ id: 1, kind: 'soi', element: 'kim', x: 0, y: 100, radius: 9, slowTime: 0, burnTime: 0, poisonStacks: 0, markTime: 0, ...over }) as Enemy
const worldOf = (...enemies: Enemy[]) => ({ enemies, hero: { x: 0, y: 0, aim: { target: { x: 0, y: 0 } } }, time: 0 }) as unknown as World
const heroRings = (world: World) =>
  recordPainter((painter) =>
    drawHero(painter, world, characterById('truongCo'), { aim: 2, step: null, motion: 'idle', seconds: 0, tier: 0 }),
  ).filter(({ shape }) => shape === 'ring').length

test('quái đứng trên bóng, biểu tượng trạng thái trên đầu, vòng làm chậm dưới chân', () => {
  const soi = foeFigure('soi')
  const slowed = enemy({ slowTime: 1, burnTime: 1, poisonStacks: 1 })

  const calls = recordPainter((painter) => drawEnemies(painter, worldOf(slowed)))
  const [shadow] = recordPainter((painter) => drawShadows(painter, [slowed]))

  expect(shadow.y).toBe(107)
  expect(calls[0]).toMatchObject({ shape: 'stage/foes.png', y: shadow.y, originY: 152 / 160 })
  expect(calls.map(({ shape, y }) => [shape, y]).slice(1)).toEqual([
    ['stage/accents.png', 107],
    ['ring', 107],
    ['diamond', 107 - soi.tall - 4],
    ['disc', 107 - soi.tall - 4],
  ])
})

test('quái mang Túy Tiên Tá Cốt có vòng ấn trên người', () => {
  const calls = recordPainter((painter) => drawEnemies(painter, worldOf(enemy({ markTime: 2 }))))
  expect(calls.map(({ shape }) => shape)).toEqual(['stage/foes.png', 'stage/accents.png', 'ring', 'diamond'])
})

test('Thiên Thanh Địa Trọc đang vững thân có thêm một vòng quanh nhân vật', () => {
  const world = armedWorld({ character: 'truongCo' })
  const before = heroRings(world)
  world.hero.braceTime = 1
  expect(heroRings(world)).toBe(before + 1)
})

test.each([
  [5, 0],
  [0, 5],
  [5, 5],
])('khiên %i và khiên Lôi Cương %i hiện chung một vòng quanh nhân vật', (shield, ward) => {
  const world = armedWorld({ character: 'truongCo' })
  const before = heroRings(world)
  Object.assign(world.hero, { shield, ward })
  expect(heroRings(world)).toBe(before + 1)
})

test('lâu la có vòng sáng và chân chạm đúng bóng', () => {
  const ally = { x: 40, y: 100, radius: 8, remaining: 5, attackIn: 0 } as Ally

  const calls = recordPainter((painter) => drawAllies(painter, { ...worldOf(), allies: [ally] }))

  expect(calls.map(({ shape }) => shape)).toEqual(['glow', 'disc', 'ring', 'stage/more.png', 'stage/more-accents.png'])
  expect(calls.slice(0, 4).map(({ y }) => y)).toEqual([108, 108, 108, 108])
  expect(calls[3].originY).toBe(152 / 160)
})
