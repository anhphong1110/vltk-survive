import { expect, test } from 'vitest'
import { FOE_FIGURES } from '../../src/art/figures'
import { characterById } from '../../src/data/characters'
import type { Ally } from '../../src/sim/allies'
import type { Enemy, World } from '../../src/sim/world'
import { drawAllies, drawEnemies, drawHero, drawShadows } from '../../src/view/actors'
import { FRONT_TURN } from '../../src/view/sprites'
import { armedWorld } from '../sim/arena'
import { recordPainter } from './painter'

const enemy = (over: Partial<Enemy>) =>
  ({ id: 1, kind: 'soi', element: 'kim', x: 0, y: 100, radius: 9, slowTime: 0, burnTime: 0, poisonStacks: 0, markTime: 0, ...over }) as Enemy
const worldOf = (...enemies: Enemy[]) => ({ enemies, hero: { x: 0, y: 0, aim: { target: { x: 0, y: 0 } } }, time: 0 }) as unknown as World

test('quái đứng trên bóng, biểu tượng trạng thái trên đầu, vòng làm chậm dưới chân', () => {
  const soi = FOE_FIGURES.soi!
  const slowed = enemy({ slowTime: 1, burnTime: 1, poisonStacks: 1 })

  const calls = recordPainter((painter) => drawEnemies(painter, worldOf(slowed)))
  const [shadow] = recordPainter((painter) => drawShadows(painter, [slowed]))

  expect(shadow.y).toBe(107)
  expect(calls[0]).toMatchObject({ shape: 'soi-kim', y: 100, originY: soi.originY })
  expect(calls.map(({ shape, y }) => [shape, y]).slice(1)).toEqual([
    ['ring', 107],
    ['diamond', 107 - soi.tall - 4],
    ['disc', 107 - soi.tall - 4],
  ])
})

test('quái mang Lôi Ấn có vòng ấn trên người', () => {
  const calls = recordPainter((painter) => drawEnemies(painter, worldOf(enemy({ markTime: 2 }))))
  expect(calls.map(({ shape }) => shape)).toEqual(['soi-kim', 'ring', 'diamond'])
})

test('Hộ Thể đang vững thân có thêm một vòng quanh nhân vật', () => {
  const world = armedWorld({ character: 'truongCo' })
  const rings = () =>
    recordPainter((painter) =>
      drawHero(painter, world, characterById('truongCo'), { moving: false, castAt: -9, turn: FRONT_TURN }),
    ).filter(({ shape }) => shape === 'ring').length

  const before = rings()
  world.hero.braceTime = 1
  expect(rings()).toBe(before + 1)
})

test('lâu la dùng hình thổ phỉ khăn vàng, có vòng sáng và chân chạm đúng bóng', () => {
  const figure = FOE_FIGURES.thoPhi!
  const ally = { x: 40, y: 100, radius: 8, remaining: 5, attackIn: 0 } as Ally

  const calls = recordPainter((painter) => drawAllies(painter, { ...worldOf(), allies: [ally] }))

  expect(calls.map(({ shape }) => shape)).toEqual(['glow', 'disc', 'ring', 'lauLa'])
  expect(calls.slice(0, 3).map(({ y }) => y)).toEqual([108, 108, 108])
  const scale = 0.8
  expect(ally.y + (figure.feetY - figure.originY * figure.height) * scale).toBeCloseTo(108)
  expect(calls[3]).toMatchObject({ y: 100, originY: figure.originY })
})
