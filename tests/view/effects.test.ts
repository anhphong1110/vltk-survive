import { expect, test } from 'vitest'
import { createEffects } from '../../src/view/effects'
import { recordPainter } from './painter'

test('quầng nổ khi quái không có hình chết cũng giảm chớp còn 35%', () => {
  const effects = createEffects()
  effects.add({ type: 'enemyDeath', x: 0, y: 0, kind: 'roiGiay', element: 'kim' })
  const alphas = (reduceFlash: boolean) =>
    recordPainter((painter) => effects.drawCorpses(painter, reduceFlash)).map(({ alpha }) => alpha)

  expect(alphas(false)).toHaveLength(1)
  expect(alphas(true)[0]).toBeCloseTo(alphas(false)[0] * 0.35)
})
