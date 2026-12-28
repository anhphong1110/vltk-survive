import { existsSync } from 'node:fs'
import { expect, test } from 'vitest'
import { artFiles, foeArt, SKILL_ART, temporaryArt } from '../../src/art/manifest.ts'
import { BOSS_SPECS } from '../../src/contracts/enemies.ts'
import { ALL_BOSSES, ALL_ENEMIES } from '../../src/data/roster.ts'
import { ALL_SKILL_SPECS } from '../../src/data/skills/catalog.ts'

test('every hostile has its own figure entry', () => {
  const fallback = foeArt('enemy:chuaCo', 'tho')
  const bosses = ALL_BOSSES.map(({ id }) => ({ id, element: BOSS_SPECS[id].element }))
  for (const { id, element } of [...ALL_ENEMIES, ...bosses]) {
    expect(foeArt(id, element === 'shifting' ? 'kim' : element), id).not.toBe(fallback)
  }
})

test('every skill is listed', () => {
  expect(Object.keys(SKILL_ART).sort()).toEqual(ALL_SKILL_SPECS.map(({ id }) => id).sort())
})

test('an unknown hostile falls back instead of crashing', () => {
  expect(foeArt('enemy:chuaCo', 'tho')).toMatchObject({ figure: 'thoPhi' })
})

test('only the Liet Hoa hero and skills still borrow art', () => {
  const fire = ALL_SKILL_SPECS.map(({ id }) => id).filter((id) => SKILL_ART[id].temporary)

  expect(fire).toHaveLength(12)
  expect([...temporaryArt()].sort()).toEqual(['hero:lietHoa', ...fire].sort())
})

test('listed files exist', () => {
  expect(artFiles().filter((file) => !existsSync(`public/assets/art/${file}`))).toEqual([])
})

test('names the twins by element', () => {
  expect(foeArt('songDaoHuynhDe', 'kim').figure).toBe('songSu0')
  expect(foeArt('songDaoHuynhDe', 'thuy').figure).toBe('songSu1')
})

test('bosses stand 1.35 to 1.8 times a person', () => {
  for (const { id } of ALL_BOSSES) for (const element of ['kim', 'thuy'] as const) {
    expect(foeArt(id, element).heightSu).toBeGreaterThanOrEqual(135)
    expect(foeArt(id, element).heightSu).toBeLessThanOrEqual(180)
  }
})
