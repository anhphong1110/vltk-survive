import { describe, expect, test, vi } from 'vitest'
import { bakeIcons, ICONS, ICON_SIZE, iconKey } from '../../src/art/icons'
import { ICON_SHEET } from '../../src/art/sheets'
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

function sheetCopies(loaded: readonly string[]) {
  const copies = new Map<string, unknown[]>()
  bakeIcons({
    textures: {
      exists: (key: string) => loaded.includes(key),
      get: (key: string) => ({ getSourceImage: () => key }),
      createCanvas: (key: string) => {
        const record = (name: string | symbol) => (...args: unknown[]) => {
          if (name === 'drawImage') copies.set(key, args)
          return { addColorStop: () => {} }
        }
        const context = new Proxy({}, { get: (_target, name) => record(name) })
        return { context, add: () => {}, refresh: () => {} }
      },
    },
  } as never)
  return copies
}

const cell = (column: number, row: number) => [ICON_SHEET, column * 256, row * 256, 256, 256, 0, 0, ICON_SIZE, ICON_SIZE]

const PAINTED = [...Object.values(HUYEN_LOI_TREE.nodes), ...GEAR.map((gear) => gear.id), ...RELICS.map((relic) => relic.id)]

describe('tấm hình biểu tượng', () => {
  test('mỗi chiêu, trang bị và bảo vật lấy đúng ô của mình, không lấn ô bên cạnh', () => {
    const copies = sheetCopies([ICON_SHEET])
    expect([...copies.keys()].sort()).toEqual(PAINTED.map(iconKey).sort())
    expect(new Set([...copies.values()].map(String)).size).toBe(PAINTED.length)
    expect(copies.get(iconKey('thienKiep'))).toEqual(cell(2, 0))
    expect(copies.get(iconKey('tranPhu'))).toEqual(cell(6, 0))
    expect(copies.get(iconKey('chuongGioDong'))).toEqual(cell(5, 1))
    expect(copies.get(iconKey('giayCo'))).toEqual(cell(3, 3))
    expect(copies.get(iconKey('ngocBoiSongNgu'))).toEqual(cell(5, 4))
    expect(copies.get(iconKey('hoPhuHacLam'))).toEqual(cell(6, 4))
    expect(copies.get(iconKey('matNaVoDien'))).toEqual(cell(2, 5))
  })

  test('tấm hình không nạp được thì giữ hình vẽ bằng mã', () => {
    expect(sheetCopies([]).size).toBe(0)
  })
})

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
