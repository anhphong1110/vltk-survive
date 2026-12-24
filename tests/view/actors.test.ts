import { afterEach, expect, test } from 'vitest'
import { ENEMY_ART } from '../../src/art/enemies'
import type { Enemy, World } from '../../src/sim/world'
import { drawEnemies } from '../../src/view/actors'
import { recordPainter } from './painter'

const roiGiay = ENEMY_ART.roiGiay

afterEach(() => {
  ENEMY_ART.roiGiay = roiGiay
})

test('mỗi loại quái có điểm đặt chân và độ cao biểu tượng riêng', () => {
  ENEMY_ART.roiGiay = { ...ENEMY_ART.chumTinh, originY: 0.9, statusOffset: 30 }
  const enemy = { id: 1, kind: 'roiGiay', element: 'kim', x: 0, y: 100, radius: 10, slowTime: 0, burnTime: 1, poisonStacks: 1 }
  const world = { enemies: [enemy as Enemy], hero: { x: 0, y: 0 }, time: 0 } as World

  const calls = recordPainter((painter) => drawEnemies(painter, world))

  expect(calls.find(({ shape }) => shape === 'roiGiay-kim')!.originY).toBe(0.9)
  expect(calls.filter(({ shape }) => shape === 'diamond' || shape === 'disc').map(({ y }) => y)).toEqual([60, 60])
})
