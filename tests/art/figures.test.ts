import { expect, test } from 'vitest'
import type { EffectPainter, SpriteOptions } from '../../src/art/effects/painter.ts'
import { FEET, foeFrame, paintFoe } from '../../src/art/figures/foes.ts'
import { paintHero } from '../../src/art/figures/hero.ts'
import { heroArt, useHeroFrames } from '../../src/art/figures/heroArt.ts'

function recordSprites() {
  const sprites: { x: number; y: number; options: SpriteOptions | undefined }[] = []
  const painter: EffectPainter = {
    draw: () => {},
    line: () => {},
    sprite: (_key, _frame, x, y, options) => sprites.push({ x, y, options }),
  }
  return { painter, sprites }
}

test('the hero is placed by the feet, at full art size', () => {
  useHeroFrames('huyenLoi', { 'lower/2/idle/0': { sheet: 'hero/lower.png', x: 0, y: 0, w: 112, h: 72, hip: { x: 56, y: 16 } } })
  const { painter, sprites } = recordSprites()

  paintHero(painter, heroArt('huyenLoi'), { aim: 2, step: null, motion: 'idle', seconds: 0, tier: 0 }, { x: 10, y: 100 })

  expect(sprites).toEqual([{ x: 10, y: 52, options: { originX: 0.5, originY: 16 / 72, scale: 1 } }])
})

test('a foe stands on the given point, as tall as asked', () => {
  const { painter, sprites } = recordSprites()

  paintFoe(painter, foeFrame('thoPhi', 'idle', 0, 0), { x: 10, y: 100 }, { scarf: 0xffffff, height: 67 })

  expect(sprites[0]).toMatchObject({ x: 10, y: 100, options: { originY: FEET.y / 160, scale: 0.5 } })
})
