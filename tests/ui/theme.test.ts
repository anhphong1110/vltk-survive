import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'

const css = readFileSync('src/ui/styles/theme.css', 'utf8')
const tokens = new Map(
  [...css.matchAll(/^\s*(--[\w-]+):\s*([^;]+);/gm)].map(([, name, value]) => [name!, value!.trim().toLowerCase()]),
)

function token(name: string): string {
  const value = tokens.get(name)
  if (value === undefined) throw new Error(`theme.css does not define ${name}`)
  const alias = /^var\((--[\w-]+)\)$/.exec(value)
  return alias ? token(alias[1]!) : value
}

const tokensWithValue = (value: string) => [...tokens.keys()].filter((name) => token(name) === value)

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const channel = Number.parseInt(hex.slice(at, at + 2), 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

function contrast(ink: string, surface: string): number {
  const [light, dark] = [luminance(ink), luminance(surface)].sort((a, b) => b - a)
  return (light! + 0.05) / (dark! + 0.05)
}

describe('theme', () => {
  test('uses the v1 palette', () => {
    expect(token('--panel')).toBe('#140f11')
    expect(token('--card')).toBe('#211719')
    expect(token('--lacquer')).toBe('#4a1714')
    expect(token('--tho')).toBe('#d99a2b')
  })

  test.each(['--text', '--text-2', '--gold', '--kim', '--moc', '--thuy', '--hoa', '--tho', '--hp', '--xp'])(
    '%s reads on every surface',
    (ink) => {
      for (const surface of ['--panel', '--card']) {
        expect(contrast(token(ink), token(surface))).toBeGreaterThanOrEqual(4.5)
      }
    },
  )

  test.each(['--lacquer', '--lacquer-lit'])('button text reads on %s', (surface) => {
    expect(contrast(token('--text'), token(surface))).toBeGreaterThanOrEqual(4.5)
  })

  test('hostile red is not reused', () => {
    expect(tokensWithValue('#ff1f5a')).toEqual(['--danger'])
  })
})
