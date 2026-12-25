import { describe, expect, test } from 'vitest'
import { elementTextColor, INK, TEXT, THEME } from '../../src/view/theme'

const sources = import.meta.glob<string>(['../../src/scenes/**/*.ts', '../../src/view/**/*.ts'], {
  query: '?raw',
  import: 'default',
  eager: true,
})

const BACKGROUNDS = [THEME.panel, THEME.night, THEME.lacquer, THEME.lacquerLit, THEME.disabled]

function luminance(color: number): number {
  const [red, green, blue] = [16, 8, 0].map((shift) => {
    const channel = ((color >> shift) & 0xff) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

function contrast(ink: string, background: number): number {
  const [light, dark] = [luminance(Number.parseInt(ink.slice(1), 16)), luminance(background)].sort((a, b) => b - a)
  return (light + 0.05) / (dark + 0.05)
}

describe('chữ', () => {
  const pairs = [
    ...Object.values(INK).flatMap((ink) => BACKGROUNDS.map((background) => [ink, background] as const)),
    [elementTextColor('huyenLoi'), THEME.panel] as const,
  ]

  test.each(pairs)('màu %s trên nền %i tương phản ít nhất 4,5', (ink, background) => {
    expect(contrast(ink, background)).toBeGreaterThanOrEqual(4.5)
  })

  test('không cỡ chữ nào dưới 7 đơn vị logic, chữ nội dung từ 8', () => {
    const written = Object.values(sources).flatMap((source) =>
      [...source.matchAll(/\b(?:size|fontSize)(?::| =)\s*['`]?(\d+)/g)].map((match) => Number(match[1])),
    )
    for (const size of [...Object.values(TEXT), ...written]) expect(size).toBeGreaterThanOrEqual(7)
    expect(TEXT.body).toBeGreaterThanOrEqual(8)
  })
})
