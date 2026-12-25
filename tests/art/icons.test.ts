import { describe, expect, test } from 'vitest'
import { ICONS, ICON_SIZE, iconKey } from '../../src/art/icons'
import { GEAR } from '../../src/data/gear'
import { RELICS } from '../../src/data/relics'
import { HUYEN_LOI_TREE } from '../../src/data/trees/huyenLoi'
import { boundsOf, recordPen, visibleSamples } from './penRecorder'

const NEEDED = [...Object.values(HUYEN_LOI_TREE.nodes), ...GEAR.map((gear) => gear.id), ...RELICS.map((relic) => relic.id)]
const MIN_DIFFERENCE = 0.2

const silhouette = (id: string) => visibleSamples(recordPen(ICONS[id]), ICON_SIZE, ICON_SIZE).map((mark) => mark !== undefined)

function difference(a: boolean[], b: boolean[]): number {
  let union = 0
  let apart = 0
  for (let index = 0; index < a.length; index++) {
    if (a[index] || b[index]) union++
    if (Boolean(a[index]) !== Boolean(b[index])) apart++
  }
  return apart / union
}

describe('biểu tượng', () => {
  test('mỗi ô cây, 25 trang bị và 4 bảo vật có biểu tượng riêng', () => {
    expect(NEEDED).toHaveLength(9 + 25 + 4)
    expect(NEEDED.filter((id) => !ICONS[id])).toEqual([])
    expect(new Set(NEEDED.map(iconKey)).size).toBe(NEEDED.length)
  })

  test('bóng dáng của hai biểu tượng bất kỳ khác nhau rõ, không tính màu', () => {
    const shapes = NEEDED.map((id) => ({ id, mask: Array.from(silhouette(id)) }))
    const alike = shapes.flatMap((first, index) =>
      shapes
        .slice(index + 1)
        .filter((second) => difference(first.mask, second.mask) < MIN_DIFFERENCE)
        .map((second) => `${first.id} ~ ${second.id}: ${difference(first.mask, second.mask).toFixed(2)}`),
    )
    expect(alike).toEqual([])
  })

  test('nằm trong khung 24x24 và đủ đậm để nhận ra', () => {
    for (const id of Object.keys(ICONS)) {
      const { left, top, right, bottom } = boundsOf(recordPen(ICONS[id]))
      expect({ id, inside: left >= 0 && top >= 0 && right <= ICON_SIZE && bottom <= ICON_SIZE }).toEqual({ id, inside: true })
    }
    for (const id of NEEDED) {
      const mask = Array.from(silhouette(id))
      const covered = mask.filter(Boolean).length / mask.length
      expect({ id, readable: covered > 0.15 && covered < 0.85 }).toEqual({ id, readable: true })
    }
  })
})
