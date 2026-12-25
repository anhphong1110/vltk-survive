import { describe, expect, test } from 'vitest'
import { FOE_FIGURES, HERO_FIGURES } from '../../src/art/figures'
import type { Figure } from '../../src/art/figures/types'
import { SCARF_COLORS } from '../../src/art/palette'
import { SCENES } from '../../src/art/scenery'
import { STAGE } from '../../src/data/stage'
import { ELEMENTS } from '../../src/data/types'
import { waveDef } from '../../src/data/waves'
import { ARENA } from '../../src/sim/arena'
import { luminanceOf, recordPen, visibleSamples, type Mark } from './penRecorder'

const BASE = '#41362f'
const paintScene = () => recordPen((pen) => SCENES.trucLam!.paint(pen, ARENA.w, ARENA.h))

test('mọi cảnh ở màn 1-5 đều có hình', () => {
  for (let wave = 1; wave <= STAGE.lastWave; wave++) expect(SCENES[waveDef(wave).scene], `màn ${wave}`).toBeDefined()
})

describe('rừng Trúc Lâm', () => {
  const marks = paintScene()
  const opaque = marks.filter((mark) => mark.alpha === 1)
  const samples = visibleSamples(opaque, ARENA.w, ARENA.h)
  const ground = mean(samples)

  test('nền tối #41362f phủ kín đấu trường', () => {
    expect(marks[0].style).toBe(BASE)
    expect(samples.every(Boolean)).toBe(true)
    expect(samples).toHaveLength(ARENA.w * ARENA.h * 9)
  })

  test('vẽ lại ra đúng hình cũ', () => {
    expect(paintScene()).toEqual(marks)
  })

  test('lớp phủ trong suốt chỉ làm nền tối thêm', () => {
    const veils = marks.filter((mark) => mark.kind === 'fill' && mark.alpha < 1)
    expect(veils.length).toBeGreaterThan(0)
    for (const veil of veils) expect(luminanceOf(veil.style)).toBeLessThan(luminanceOf(BASE))
  })

  const actors: [string, Figure, string][] = [
    ...Object.entries(HERO_FIGURES).map(([id, figure]): [string, Figure, string] => [id, figure, '#d99a2b']),
    ...Object.entries(FOE_FIGURES).flatMap(([id, figure]) =>
      ELEMENTS.map((element): [string, Figure, string] => [`${id}-${element}`, figure, SCARF_COLORS[element]]),
    ),
  ]

  test.each(actors)('nền tối hơn hẳn %s', (_id, figure, accent) => {
    const frame = figure.motions.includes('idle') ? 'idle-front/0' : 'run-front/0'
    const painted = recordPen((pen) => figure.paint(pen, frame, { accent, tier: 0 }))
    expect(ground).toBeLessThan(mean(visibleSamples(painted, figure.width, figure.height)) * 0.7)
  })
})

function mean(samples: (Mark | undefined)[]): number {
  const known = new Map<string, number>()
  let total = 0
  let count = 0
  for (const mark of samples) {
    if (!mark) continue
    const value = known.get(mark.style) ?? luminanceOf(mark.style)
    known.set(mark.style, value)
    total += value
    count++
  }
  return total / count
}
