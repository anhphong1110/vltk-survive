import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { filesOf, groupsForWave, type ArtGroup } from '../../src/art/artGroups.ts'
import { loadArt } from '../../src/art/load.ts'
import { ICON_IDS } from '../../src/art/iconIndex.ts'
import { BOSS_SPECS, type HostileKindId } from '../../src/contracts/enemies.ts'
import { ALL_BOSSES, ALL_ENEMIES } from '../../src/data/roster.ts'
import { WAVE_TABLES_01_30 } from '../../src/data/waves/w11_30.ts'

const ART = 'public/assets/art'
const GROUPS: readonly ArtGroup[] = ['common', 'zone:trucLam', 'zone:trucLamDem', 'zone:coTran', 'zone:tuyetSon', 'zone:maDien']
const FRAMES = JSON.parse(readFileSync('src/art/foes/frames.json', 'utf8')) as Record<string, { cell: number; run: number }>

const RENAMED: Partial<Record<HostileKindId, readonly string[]>> = {
  'enemy:cuocPhi': ['thoPhi'],
  'enemy:noTruc': ['cungThu'],
  'enemy:tuyetLang': ['soi'],
  traiChuHacLam: ['traiChu'],
  hongDangNuongTu: ['hoaDangNuong'],
  songDaoHuynhDe: ['songSu0', 'songSu1'],
}

const sheetsOf = (kind: HostileKindId) =>
  (RENAMED[kind] ?? [kind.replace('enemy:', '')]).flatMap((name) => {
    const stem = FRAMES[name]!.run > 0 ? name : `${name}-windup`
    return [`foes/${stem}.webp`, `foes/${stem}-mask.webp`]
  })

const summonedBy = (kind: HostileKindId) =>
  [...ALL_ENEMIES, ...ALL_BOSSES]
    .filter(({ id }) => id === kind)
    .flatMap(({ attacks }) => attacks.flatMap(({ delivery }) => (delivery.kind === 'summon' ? [delivery.enemyId] : [])))

const filesNow = (wave: number) => groupsForWave(wave).now.flatMap(filesOf)

describe('art groups', () => {
  test('have every foe of each of the thirty waves at hand, summons included', () => {
    for (const { wave, roster, bossId } of WAVE_TABLES_01_30) {
      const spawned = bossId ? [bossId, ...summonedBy(bossId)] : roster
      expect(filesNow(wave), `wave ${wave}`).toEqual(expect.arrayContaining(spawned.flatMap(sheetsOf)))
    }
    expect(WAVE_TABLES_01_30).toHaveLength(30)
    expect(Object.keys(BOSS_SPECS).flatMap((boss) => summonedBy(boss as HostileKindId))).toContain('enemy:dangDong')
  })

  test('name the scene of each wave', () => {
    const scenes = [1, 4, 5, 6, 7, 8, 15, 16, 23, 24, 30].map((wave) => groupsForWave(wave).now)

    expect(scenes.map(([first, scene]) => `${first} ${scene}`)).toEqual([
      'trucLam', 'trucLam', 'trucLamDem', 'trucLam', 'trucLam', 'coTran', 'coTran', 'tuyetSon', 'tuyetSon', 'maDien', 'maDien',
    ].map((scene) => `common zone:${scene}`))
  })

  test('start the first wave without the later zones', () => {
    const { now, next } = groupsForWave(1)
    const files = [...now, ...next].flatMap(filesOf)

    expect(files.filter((file) => /coTran|tuyetSon|maDien/.test(file))).toEqual([])
    expect(files.filter((file) => /^foes\/(dangDong|soi|hoaBinh)/.test(file))).toEqual([])
  })

  test('fetch ahead the different scenes of the next two waves', () => {
    expect(groupsForWave(4).next).toEqual(['zone:trucLamDem'])
    expect(groupsForWave(5).next).toEqual(['zone:trucLam'])
    expect(groupsForWave(6).next).toEqual(['zone:coTran'])
    expect(groupsForWave(7).next).toEqual(['zone:coTran'])
    expect(groupsForWave(24).next).toEqual([])
    expect(groupsForWave(30).next).toEqual([])
  })

  test('list files that exist, each in one group only', () => {
    const files = GROUPS.flatMap(filesOf)

    expect(files.filter((file) => !existsSync(`${ART}/${file}`))).toEqual([])
    expect(files.filter((file, index) => files.indexOf(file) !== index)).toEqual([])
  })

  test('leave no zone or foe picture out', () => {
    const pictures = ['zones', 'foes'].flatMap((folder) =>
      readdirSync(`${ART}/${folder}`, { recursive: true, encoding: 'utf8' })
        .filter((name) => name.endsWith('.webp'))
        .map((name) => `${folder}/${name}`))

    expect(GROUPS.flatMap(filesOf)).toEqual(expect.arrayContaining(pictures))
  })

  test('keep the affix icons and the old backdrops with the common art', () => {
    const icons = ICON_IDS.affix.map((id) => `icons/affix/${id}.webp`)

    expect(filesOf('common')).toEqual(expect.arrayContaining([...icons, 'stage/day.webp', 'stage/foes.png']))
  })

  test('cut foe sheets at the cell size they were painted at', () => {
    const cut = new Map<string, unknown>()
    const load = { json: () => {}, image: () => {}, spritesheet: (key: string, _url: string, size: unknown) => cut.set(key, size) }

    loadArt({ load } as never, ['foes/thietGiac.webp', 'foes/traiChu-windup-mask.webp'])

    expect(cut.get('foes/thietGiac.webp')).toEqual({ frameWidth: 256, frameHeight: 256 })
    expect(cut.get('foes/traiChu-windup-mask.webp')).toEqual({ frameWidth: 384, frameHeight: 384 })
  })
})
