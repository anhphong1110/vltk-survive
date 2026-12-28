import { existsSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { filesOf } from '../../src/art/artGroups.ts'
import { foeArt } from '../../src/art/manifest.ts'
import { LienKetPairs } from '../../src/battle/draw/lienKetPairs.ts'
import { drawStatusMarks, statusMarks } from '../../src/battle/draw/statusMarks.ts'
import { affixBit } from '../../src/contracts/enemies.ts'
import { createWorldSnapshot, ENTITY_FLAGS, type WorldSnapshot } from '../../src/contracts/snapshot.ts'
import { DEPTH_SCALE } from '../../src/shell/groundProjection.ts'
import { recordLayers, type Drawn } from './recorder.ts'

const { burning, stunned, slowed, shielded, elite, bleeding } = ENTITY_FLAGS
const AFFIXES = ['tanKhi', 'hoGiap', 'lienKet', 'phanChan', 'hoaHoan', 'hanSuong', 'phanTach', 'tocHanh'] as const

interface Foe {
  x?: number
  z?: number
  flags?: number
  affixMask?: number
}

const worldOf = (...foes: Foe[]): WorldSnapshot => {
  const world = createWorldSnapshot()
  world.hostileKinds = ['enemy:cuocPhi']
  const { enemies } = world
  enemies.count = foes.length
  foes.forEach(({ x = 0, z = 0, flags = 0, affixMask = 0 }, slot) => {
    enemies.uid[slot] = slot + 1
    enemies.x[slot] = enemies.previousX[slot] = x
    enemies.z[slot] = enemies.previousZ[slot] = z
    enemies.flags[slot] = flags
    enemies.affixMask[slot] = affixMask
    enemies.radius[slot] = 16
  })
  return world
}

const status = (world: WorldSnapshot, pairs = new LienKetPairs()) => {
  const recorded = recordLayers()
  drawStatusMarks(recorded.layers, world, 1, pairs)
  return recorded.drawn('status')
}

type Shape = Extract<Drawn, { kind: 'shape' }>
type Line = Extract<Drawn, { kind: 'line' }>
type Sprite = Extract<Drawn, { kind: 'sprite' }>

const shapes = (drawn: readonly Drawn[]) => drawn.filter((item): item is Shape => item.kind === 'shape')
const tethers = (drawn: readonly Drawn[]) => drawn.filter((item): item is Line => item.kind === 'line')
const icons = (drawn: readonly Drawn[]) => drawn.filter((item): item is Sprite => item.kind === 'sprite')

describe('status marks', () => {
  test('shows at most two marks, the most urgent first', () => {
    expect(statusMarks(burning | stunned | slowed, affixBit('tanKhi'))).toEqual(['stunned', 'tanKhi'])
    expect(statusMarks(burning | bleeding | slowed, 0)).toEqual(['burning', 'bleeding'])
  })

  test('shows the armour affix only while no shield is up', () => {
    expect(statusMarks(shielded, affixBit('hoGiap'))).toEqual(['shielded'])
    expect(statusMarks(0, affixBit('hoGiap'))).toEqual(['armored'])
  })

  test('draws nothing over an unmarked foe', () => {
    expect(status(worldOf({ flags: elite }))).toEqual([])
  })

  test('draws a different badge for every mark, side by side above the head', () => {
    const flagged = [stunned, shielded, burning, bleeding, slowed].map((flags) => ({ flags }))
    const affixed = AFFIXES.map((affix) => ({ affixMask: affixBit(affix) }))
    const badges = [...flagged, ...affixed].map((foe) => {
      const drawn = status(worldOf(foe))
      return [...shapes(drawn).map(({ shape, color }) => `${shape}:${color}`), ...icons(drawn).map(({ key }) => key)].join()
    })
    expect(new Set(badges).size).toBe(13)

    const pair = shapes(status(worldOf({ x: 100, z: 100, flags: stunned | burning })))
    expect(new Set(pair.map((item) => item.x)).size).toBe(2)
    expect(Math.max(...pair.map((item) => item.y))).toBeLessThan(100 * DEPTH_SCALE - 90)
  })

  test('marks every affix with its icon, 26 su wide, clear of the head', () => {
    for (const affix of AFFIXES) {
      const drawn = status(worldOf({ affixMask: affixBit(affix) }))
      const [icon] = icons(drawn)

      expect(shapes(drawn), affix).toEqual([])
      expect(icon).toMatchObject({ key: `icons/affix/${affix}.webp`, frame: '__BASE', options: { width: 26, height: 26 } })
      expect(icon!.y + 13).toBeLessThan(-foeArt('enemy:cuocPhi', 'kim').heightSu)
      expect(existsSync(`public/assets/art/${icon!.key}`)).toBe(true)
      expect(filesOf('common')).toContain(icon!.key)
    }
  })

  test('keeps two marks apart, a status glyph beside an affix icon', () => {
    const both = status(worldOf({ affixMask: affixBit('tanKhi') | affixBit('lienKet') }))
    const mixed = status(worldOf({ flags: stunned, affixMask: affixBit('tanKhi') }))

    const [first, second] = icons(both)
    expect(second!.x - first!.x).toBeGreaterThanOrEqual(26)
    expect(icons(mixed)).toHaveLength(1)
    expect(icons(mixed)[0]!.x - shapes(mixed)[0]!.x).toBeGreaterThanOrEqual(23)
  })

  test('tethers linked elites within reach', () => {
    const owner = { flags: elite, affixMask: affixBit('lienKet') }

    expect(tethers(status(worldOf(owner, { flags: elite, x: 260 })))).toHaveLength(1)
    expect(tethers(status(worldOf(owner, { flags: elite, x: 261 })))).toHaveLength(0)
    expect(tethers(status(worldOf(owner, { x: 100 })))).toHaveLength(0)
  })

  test('drops the tether once the partner is gone', () => {
    const world = worldOf({ flags: elite, affixMask: affixBit('lienKet') }, { flags: elite, x: 100 })
    const pairs = new LienKetPairs()
    status(world, pairs)

    world.enemies.count = 1

    expect(tethers(status(world, pairs))).toHaveLength(0)
  })

  test('drops a kept tether when the partner is no longer elite', () => {
    const world = worldOf({ flags: elite, affixMask: affixBit('lienKet') }, { flags: elite, x: 100 })
    const pairs = new LienKetPairs()
    expect(tethers(status(world, pairs))).toHaveLength(1)

    world.enemies.flags[1] = 0

    expect(tethers(status(world, pairs))).toHaveLength(0)
  })
})
