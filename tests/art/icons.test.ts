import { describe, expect, test, vi } from 'vitest'
import { bakeIcons, ICONS, ICON_SIZE, iconKey } from '../../src/art/icons'
import { GEAR } from '../../src/data/gear'
import { RELICS } from '../../src/data/relics'
import { HUYEN_LOI_TREE } from '../../src/data/trees/huyenLoi'
import { contrast, rgb } from '../view/contrast'
import { boundsOf, recordPen, visibleSamples } from './penRecorder'

vi.mock('phaser', () => ({}))

const stops = (style: string) => style.match(/#[0-9a-f]{6}/gi)!

const DRAWN_SIZES: [readonly string[], number][] = [
  [Object.values(HUYEN_LOI_TREE.nodes), 22],
  [GEAR.map((gear) => gear.id), 24],
  [RELICS.map((relic) => relic.id), 16],
]
const NEEDED = DRAWN_SIZES.flatMap(([ids]) => ids)
const MIN_DIFFERENCE = 0.25
const MIN_CONTRAST = 3

const drawnSize = (id: string) => DRAWN_SIZES.find(([ids]) => ids.includes(id))![1]

const silhouette = (id: string) => visibleSamples(recordPen(ICONS[id]), ICON_SIZE, ICON_SIZE).map((mark) => mark !== undefined)

function atSize(id: string, size: number): boolean[] {
  const samples = silhouette(id)
  const side = Math.sqrt(samples.length)
  const covered = new Array<number>(size * size).fill(0)
  const total = new Array<number>(size * size).fill(0)
  for (let index = 0; index < samples.length; index++) {
    const pixel = Math.floor((Math.floor(index / side) * size) / side) * size + Math.floor(((index % side) * size) / side)
    total[pixel]++
    if (samples[index]) covered[pixel]++
  }
  return covered.map((count, pixel) => count * 2 >= total[pixel])
}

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

  test('bóng dáng của hai biểu tượng bất kỳ khác nhau rõ ở cỡ được vẽ, không tính màu', () => {
    const alike = NEEDED.flatMap((first, index) =>
      NEEDED.slice(index + 1).flatMap((second) => {
        const size = Math.min(drawnSize(first), drawnSize(second))
        const apart = difference(atSize(first, size), atSize(second, size))
        return apart < MIN_DIFFERENCE ? [`${first} ~ ${second}: ${apart.toFixed(2)}`] : []
      }),
    )
    expect(alike).toEqual([])
  })

  test('màu của biểu tượng trong cây nổi trên nền ô', () => {
    const badges = [ICONS.roundBadge, ICONS.squareBadge].map((draw) => stops(recordPen(draw)[0].style))
    const faint = Object.values(HUYEN_LOI_TREE.nodes).flatMap((id) =>
      recordPen(ICONS[id])
        .filter((mark) => mark.kind === 'fill')
        .flatMap((mark) => {
          const color = stops(mark.style)[1] ?? stops(mark.style)[0]
          const worst = Math.min(...badges.flat().map((under) => contrast(rgb(color), rgb(under))))
          return worst < MIN_CONTRAST ? [`${id} ${color} ${worst.toFixed(1)}`] : []
        }),
    )
    expect([...new Set(faint)]).toEqual([])
  })

  test('ảnh nung có cạnh lũy thừa của 2 để thu nhỏ bằng mipmap', () => {
    const sizes: number[] = []
    const context = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) })
    bakeIcons({
      textures: {
        exists: () => false,
        createCanvas: (_key: string, width: number, height: number) => {
          sizes.push(width, height)
          return { context, add: () => {}, refresh: () => {} }
        },
      },
    } as never)
    expect(sizes.length).toBeGreaterThan(0)
    expect(sizes.filter((size) => (size & (size - 1)) !== 0 || size > 128)).toEqual([])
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
