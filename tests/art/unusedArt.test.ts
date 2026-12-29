import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, test } from 'vitest'
import { filesOf, sceneOfWave, type ArtGroup } from '../../src/art/artGroups.ts'
import { BOOKS } from '../../src/art/effects/flipbook.ts'
import { GLYPHS } from '../../src/art/effects/glyphs/index.ts'
import { VFX_SHEETS } from '../../src/art/effects/vfxSheets.ts'
import { CELL, foeFrame, SHEETS } from '../../src/art/figures/foes.ts'
import foeFrames from '../../src/art/foes/frames.json'
import type { FoeName } from '../../src/art/foes/sheetFiles.ts'
import { ICON_IDS, iconFile, type IconGroup } from '../../src/art/iconIndex.ts'
import { HERO_FILES } from '../../src/art/sheets.ts'
import { SAMPLES } from '../../src/audio/v1/samples.ts'
import type { SectId } from '../../src/contracts/skills.ts'
import { WAVE_TABLES_01_30 } from '../../src/data/waves/w11_30.ts'

const ASSETS = 'public/assets'
const STAGE_COLUMNS = 6

const entriesUnder = (directory: string) =>
  readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => !entry.isDirectory() && !entry.name.startsWith('.'))
    .map((entry) => ({ path: join(entry.parentPath, entry.name), isLink: entry.isSymbolicLink() }))

const filesUnder = (directory: string) => entriesUnder(directory).map(({ path }) => path)

const battleCode = () => filesUnder('src/battle').map((file) => readFileSync(file, 'utf8')).join('\n')

const artGroups: readonly ArtGroup[] = [
  'common',
  ...(Object.keys(HERO_FILES) as SectId[]).map((sect): ArtGroup => `sect:${sect}`),
  ...new Set(WAVE_TABLES_01_30.map(({ wave }): ArtGroup => `zone:${sceneOfWave(wave)}`)),
]

const artInUse = () => [
  ...artGroups.flatMap(filesOf),
  ...(Object.keys(ICON_IDS) as IconGroup[]).flatMap((group) => ICON_IDS[group].map((id) => iconFile({ group, id }))),
  ...Object.values(HERO_FILES).map(({ portrait }) => portrait),
].map((file) => `art/${file}`)

const soundsInUse = () => Object.values(SAMPLES).map(({ file }) => `sfx/${file}.mp3`)

const styledInUse = () =>
  filesUnder('src')
    .filter((file) => file.endsWith('.css'))
    .flatMap((file) => [...readFileSync(file, 'utf8').matchAll(/url\(["']?\/assets\/([^"')]+)/g)])
    .map(([, file]) => file!)

const filesInUse = () => new Set([...artInUse(), ...soundsInUse(), ...styledInUse()])

const pngRows = (file: string) => readFileSync(join(ASSETS, 'art', file)).readUInt32BE(20) / CELL

describe('the public folder', () => {
  test('ships nothing the game never loads', () => {
    const used = filesInUse()

    expect(filesUnder(ASSETS).map((file) => relative(ASSETS, file)).filter((file) => !used.has(file))).toEqual([])
  })

  test('has every file the game loads', () => {
    expect([...filesInUse()].filter((file) => !existsSync(join(ASSETS, file)))).toEqual([])
  })

  test('holds real files, not links', () => {
    expect(entriesUnder(ASSETS).filter(({ isLink }) => isLink)).toEqual([])
  })

  test('loads no book or effect sheet that the battle never draws', () => {
    const code = battleCode()
    const idleBooks = Object.keys(BOOKS).filter((name) => !new RegExp(`BOOKS\\.${name}\\b|groundClip\\('${name}'`).test(code))
    const idleSheets = Object.keys(VFX_SHEETS).filter((name) => !code.includes(`'${name}'`))

    expect([...idleBooks, ...idleSheets]).toEqual([])
  })

  test('bakes no glyph that the battle never draws', () => {
    const code = battleCode()

    expect(Object.keys(GLYPHS).filter((name) => !code.includes(`'${name}'`))).toEqual([])
  })

  test('keeps no stage sheet row that no foe stands on', () => {
    const drawn = (Object.keys(foeFrames) as FoeName[]).map((figure) => foeFrame(figure, 'idle', 0, 0))

    for (const { art, mask } of Object.values(SHEETS)) {
      const rows = new Set(drawn.filter(({ sheet }) => sheet === art)
        .map(({ frame }) => Math.floor(frame / STAGE_COLUMNS)))

      expect([...rows].sort(), art).toEqual(Array.from({ length: pngRows(art) }, (_, row) => row))
      expect(pngRows(mask), mask).toBe(pngRows(art))
    }
  })
})

const artTools = () => readdirSync('tools').filter((name) => name.endsWith('-art'))

describe('the art tools', () => {
  test('each record where their pictures come from', () => {
    expect(artTools().filter((name) => !existsSync(join('tools', name, 'sources.json')))).toEqual([])
  })

  test('are each credited', () => {
    const credits = readFileSync('CREDITS.md', 'utf8')

    expect(artTools().filter((name) => !credits.includes(`tools/${name}`))).toEqual([])
  })

  test('record every Côn Lôn sheet they ship', () => {
    const sources = readFileSync('tools/con-lon-art/sources.json', 'utf8')

    expect(filesUnder(`${ASSETS}/art/con-lon`).filter((file) => !sources.includes(`"${file}"`))).toEqual([])
  })
})

describe('the source tree', () => {
  test('borrows no art for the time being', () => {
    expect(filesUnder('src/art').filter((file) => /temporary/i.test(readFileSync(file, 'utf8')))).toEqual([])
  })

  test('has no 3D library', () => {
    const { dependencies, devDependencies } = JSON.parse(readFileSync('package.json', 'utf8')) as
      Record<'dependencies' | 'devDependencies', Record<string, string>>

    expect(Object.keys({ ...dependencies, ...devDependencies }).filter((name) => /\bthree\b/.test(name))).toEqual([])
  })

  test('keeps every file within 500 lines', () => {
    const tooLong = filesUnder('src').filter((file) => readFileSync(file, 'utf8').split('\n').length > 501)

    expect(tooLong).toEqual([])
  })
})
