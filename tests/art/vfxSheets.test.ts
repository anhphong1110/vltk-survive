import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { COMMON_SHEETS, FIRE_SKILL_SHEETS, VFX_SHEETS, type SheetName } from '../../src/art/effects/vfxSheets.ts'
import { loadArt } from '../../src/art/load.ts'
import { artFiles } from '../../src/art/manifest.ts'

const NAMES = Object.keys(VFX_SHEETS) as SheetName[]
const pathOf = (name: SheetName) => `public/assets/art/${name}.webp`

function webpSize(path: string) {
  const bytes = readFileSync(path)
  const chunk = bytes.toString('ascii', 12, 16)
  if (chunk === 'VP8X') return { width: bytes.readUIntLE(24, 3) + 1, height: bytes.readUIntLE(27, 3) + 1 }
  if (chunk === 'VP8 ') return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff }
  const packed = bytes.readUInt32LE(21)
  return { width: (packed & 0x3fff) + 1, height: ((packed >> 14) & 0x3fff) + 1 }
}

describe('effect sheets', () => {
  test('lists 29 sheets, each filling its file with whole cells', () => {
    expect(NAMES).toHaveLength(29)
    for (const name of NAMES) {
      const { width, height, columns, frames } = VFX_SHEETS[name]
      expect(existsSync(pathOf(name)), name).toBe(true)
      expect(webpSize(pathOf(name)), name).toEqual({
        width: width * columns,
        height: height * Math.ceil(frames / columns),
      })
    }
  })

  test('shares every thunder sheet and the two fire statuses between all battles', () => {
    const shared = NAMES.filter((name) => name.startsWith('thunder/') || name === 'fire/bleed' || name === 'fire/burning')

    expect([...COMMON_SHEETS].sort()).toEqual(shared.sort())
    expect(COMMON_SHEETS.filter((name) => FIRE_SKILL_SHEETS.includes(name))).toEqual([])
    expect([...COMMON_SHEETS, ...FIRE_SKILL_SHEETS].sort()).toEqual([...NAMES].sort())
  })

  test('holds a battle back for the common sheets only', () => {
    const files = artFiles()

    expect(COMMON_SHEETS.filter((name) => !files.includes(`${name}.webp`))).toEqual([])
    expect(FIRE_SKILL_SHEETS.filter((name) => files.includes(`${name}.webp`))).toEqual([])
  })

  test('cuts a loaded sheet into its cells', () => {
    const cut = new Map<string, unknown>()
    const load = {
      json: () => {},
      image: () => {},
      spritesheet: (key: string, _url: string, size: unknown) => cut.set(key, size),
    }

    loadArt({ load } as never)

    expect(cut.get('thunder/nova.webp')).toEqual({ frameWidth: 240, frameHeight: 176 })
    expect(cut.get('fire/bleed.webp')).toEqual({ frameWidth: 88, frameHeight: 88 })
  })
})
