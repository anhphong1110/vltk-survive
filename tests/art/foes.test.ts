import type { Scene } from 'phaser'
import { describe, expect, test } from 'vitest'
import { FOE_FIGURES } from '../../src/art/figures'
import { figureFrames } from '../../src/art/figures/bake'
import type { FrameKey } from '../../src/art/figures/types'
import { SCARF_COLORS } from '../../src/art/palette'
import { BOSS_STATS, isBoss } from '../../src/data/bosses'
import { ENEMIES } from '../../src/data/enemies'
import { STAGE } from '../../src/data/stage'
import { ELEMENTS, type Element } from '../../src/data/types'
import { spawnMix, waveDef } from '../../src/data/waves'
import type { ActorKind, Enemy } from '../../src/sim/enemies'
import { bakeBosses, bakeEnemies, enemyFrame } from '../../src/view/sprites'
import { boundsOf, luminanceOf, recordPen, visibleSamples, type Mark } from './penRecorder'

type Kind = 'thoPhi' | 'soi' | 'cungThu' | 'traiChu'

const KINDS: Kind[] = ['thoPhi', 'soi', 'cungThu', 'traiChu']
const HUMANS = ['thoPhi', 'cungThu', 'traiChu'] as const
const SAMPLES = 3
const WEAPON: Record<(typeof HUMANS)[number], string> = { thoPhi: '#c9d3d8', cungThu: '#b8793a', traiChu: '#e4ecef' }
const TRIM: Record<(typeof HUMANS)[number], string> = { thoPhi: '#8c7a55', cungThu: '#a98f5c', traiChu: '#d8b36a' }
const ROBE: Record<(typeof HUMANS)[number], string> = { thoPhi: '#46543f', cungThu: '#6d5a3c', traiChu: '#5a3424' }
const SKIN = ['#cf9d76', '#96684a']
const GRIP = '#6b4426'
const TROUSERS = '#302a2c'
const BOOTS = '#1f1a1a'
const FUR_LEGS = ['#8a8078', '#5d5450']
const PAW = '#453b39'

const radiusOf = (kind: ActorKind) => (isBoss(kind) ? BOSS_STATS[kind].radius : ENEMIES[kind].radius)
const figureOf = (kind: Kind) => FOE_FIGURES[kind]!
const scaleOf = (kind: Kind) => (kind === 'traiChu' ? 2 : 1)

const painted = new Map<string, Mark[]>()
function paint(kind: Kind, frame: FrameKey, element: Element = 'hoa'): Mark[] {
  const key = `${kind}/${frame}/${element}`
  const marks = painted.get(key) ?? recordPen((pen) => figureOf(kind).paint(pen, frame, { accent: SCARF_COLORS[element], tier: 0 }))
  painted.set(key, marks)
  return marks
}

const framesOfKind = (kind: Kind) => figureFrames(figureOf(kind))
const sampled = (kind: Kind, marks: readonly Mark[]) => visibleSamples(marks, figureOf(kind).width, figureOf(kind).height)
const fills = (marks: readonly Mark[], style: string) => marks.filter((mark) => mark.kind === 'fill' && mark.style === style)
const gradients = (marks: readonly Mark[], color: string) =>
  marks.filter((mark) => mark.kind === 'fill' && mark.style.startsWith('linear') && mark.style.includes(color))
const middle = (mark: Mark) => {
  const { left, right, top, bottom } = boundsOf([mark])
  return { x: (left + right) / 2, y: (top + bottom) / 2 }
}
const handsOf = (marks: readonly Mark[]) => SKIN.flatMap((skin) => fills(marks, skin).filter((mark) => mark.round))
const between = (a: Mark['points'][number], b: Mark['points'][number]) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

function toSegment(point: { x: number; y: number }, [a, b]: Mark['points']): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const along = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(point.x - a.x - dx * along, point.y - a.y - dy * along)
}

function largestPiece(samples: (Mark | undefined)[], columns: number): number {
  const seen = new Uint8Array(samples.length)
  let largest = 0
  let total = 0
  for (let start = 0; start < samples.length; start++) {
    if (!samples[start] || seen[start]) continue
    const queue = [start]
    seen[start] = 1
    for (let head = 0; head < queue.length; head++) {
      const at = queue[head]
      for (const row of [-columns, 0, columns]) {
        for (const column of [-1, 0, 1]) {
          const next = at + row + column
          if (next < 0 || next >= samples.length || seen[next] || !samples[next]) continue
          seen[next] = 1
          queue.push(next)
        }
      }
    }
    total += queue.length
    largest = Math.max(largest, queue.length)
  }
  return largest / total
}

function boundary(samples: (Mark | undefined)[], columns: number, style: string): Mark[] {
  return samples.flatMap((mark, index) =>
    mark?.style === style
      ? [index - 1, index + 1, index - columns, index + columns]
          .map((near) => samples[near])
          .filter((near): near is Mark => near !== undefined && near.style !== style)
      : [],
  )
}

const rgb = (color: string) => [1, 3, 5].map((at) => Number.parseInt(color.slice(at, at + 2), 16))
const distance = (a: string, b: string) => Math.hypot(...rgb(a).map((value, index) => value - rgb(b)[index]))
const stops = (style: string) => style.match(/#[0-9a-f]{6}/gi)!

function inScarfRegion(kind: Kind, marks: readonly Mark[]): (x: number, y: number) => boolean {
  if (kind === 'soi') return () => true
  const skull = boundsOf(gradients(marks, SKIN[0]))
  if (kind === 'thoPhi') {
    const nose = (skull.top + skull.bottom) / 2
    return (x, y) => x >= skull.left && x <= skull.right && y >= nose && y <= skull.bottom
  }
  const torso = boundsOf([gradients(marks, ROBE[kind])[1]])
  const collarbone = torso.top + (torso.bottom - torso.top) * 0.4
  return (x, y) => x >= torso.left && x <= torso.right && y >= skull.bottom - 2 * scaleOf(kind) && y <= collarbone
}

const stageWaves = Array.from({ length: STAGE.lastWave }, (_, index) => index + 1)

test('mọi quái, quái do boss gọi và boss ở màn 1-5 đều có hình', () => {
  const kinds = new Set<ActorKind>(['thoPhi'])
  for (const wave of stageWaves) {
    for (const { kind } of spawnMix(wave)) kinds.add(kind)
    const { boss } = waveDef(wave)
    if (boss) kinds.add(boss)
  }
  expect([...kinds].sort()).toEqual([...KINDS].sort())
  for (const kind of kinds) expect(FOE_FIGURES[kind], kind).toBeDefined()
})

test('năm hành cho năm màu khăn, khác nhau ít nhất 60 khoảng cách RGB', () => {
  const colors = ELEMENTS.map((element) => SCARF_COLORS[element])
  for (const [index, color] of colors.entries()) {
    for (const other of colors.slice(index + 1)) expect(distance(color, other), `${color} ${other}`).toBeGreaterThanOrEqual(60)
  }
})

describe.each(KINDS)('quái %s', (kind) => {
  const figure = figureOf(kind)
  const radius = radiusOf(kind)

  test('một hướng, 6 khung chạy khác nhau', () => {
    expect([figure.facings, figure.motions]).toEqual([['front'], ['run']])
    const frames = framesOfKind(kind)
    expect(frames).toHaveLength(6)
    expect(new Set(frames.map((frame) => JSON.stringify(paint(kind, frame)))).size).toBe(6)
  })

  test('mọi khung hình quái có nét vẽ, không NaN, nằm trong khung', () => {
    for (const frame of framesOfKind(kind)) {
      const marks = paint(kind, frame)
      expect(marks.length, frame).toBeGreaterThan(15)
      const points = marks.flatMap((mark) => mark.points)
      expect(points.every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y)), frame).toBe(true)
      const { left, right, top, bottom } = boundsOf(marks)
      expect(Math.min(left, top), frame).toBeGreaterThanOrEqual(0)
      expect(right, frame).toBeLessThanOrEqual(figure.width)
      expect(bottom, frame).toBeLessThanOrEqual(figure.height)
    }
  })

  test('chân đặt đúng đáy vòng va chạm, nơi có bóng', () => {
    expect(figure.feetY - figure.originY * figure.height).toBeCloseTo(radius - 2)
  })

  test('không bộ phận nào rời khỏi thân', () => {
    for (const frame of framesOfKind(kind)) {
      expect(largestPiece(sampled(kind, paint(kind, frame)), figure.width * SAMPLES), frame).toBeGreaterThan(0.99)
    }
  })

  test('thân quái rộng ít nhất bằng 1.4 lần bán kính va chạm, nằm giữa trục lật', () => {
    for (const frame of framesOfKind(kind)) {
      const body = paint(kind, frame).filter((mark) => mark.kind === 'fill' && mark.style !== (kind === 'soi' ? '' : WEAPON[kind]))
      const { left, right } = boundsOf(body)
      expect(right - left, frame).toBeGreaterThanOrEqual(radius * 1.4)
      expect(right - left, frame).toBeLessThanOrEqual(radius * 4.2)
      expect(Math.abs((left + right) / 2 - figure.width / 2), frame).toBeLessThanOrEqual(radius * 0.5)
    }
  })

  test('khăn hoặc vòng cổ mang đúng màu hành, lộ rõ và tách khỏi nền áo', () => {
    for (const element of ELEMENTS) {
      const color = SCARF_COLORS[element]
      for (const frame of framesOfKind(kind)) {
        const marks = paint(kind, frame, element)
        const samples = sampled(kind, marks)
        const worn = inScarfRegion(kind, marks)
        const columns = figure.width * SAMPLES
        const shown =
          samples.filter(
            (mark, index) =>
              mark?.style === color && worn(((index % columns) + 0.5) / SAMPLES, (Math.floor(index / columns) + 0.5) / SAMPLES),
          ).length /
          SAMPLES ** 2
        expect(shown, `${element} ${frame}`).toBeGreaterThanOrEqual(8 * scaleOf(kind))
        const near = boundary(samples, figure.width * SAMPLES, color)
        const clear = near.filter((mark) => stops(mark.style).every((stop) => distance(stop, color) >= 45))
        expect(clear.length / near.length, `${element} ${frame}`).toBeGreaterThanOrEqual(0.8)
      }
    }
  })

  test('biểu tượng trạng thái nằm trên đỉnh đầu', () => {
    for (const frame of framesOfKind(kind)) {
      const head = kind === 'soi' ? paint(kind, frame) : [...gradients(paint(kind, frame), SKIN[0]), ...fills(paint(kind, frame), '#1c1a1c')]
      expect(figure.feetY - figure.tall, frame).toBeLessThanOrEqual(boundsOf(head).top)
      expect(figure.feetY - figure.tall, frame).toBeGreaterThan(boundsOf(head).top - 8 * scaleOf(kind))
    }
  })
})

describe.each(HUMANS)('người %s', (kind) => {
  const figure = figureOf(kind)
  const scale = scaleOf(kind)

  test.each(framesOfKind(kind))('%s: tay, đầu, hông, chân nối liền', (frame) => {
    const marks = paint(kind, frame)
    const hands = handsOf(marks)
    const cuffs = fills(marks, TRIM[kind]).filter((mark) => !mark.round)
    expect([hands.length, cuffs.length]).toEqual([2, 2])
    for (const hand of hands) {
      const gaps = cuffs.map((cuff) => Math.hypot(middle(hand).x - middle(cuff).x, middle(hand).y - middle(cuff).y))
      expect(Math.min(...gaps)).toBeLessThan(2.5 * scale)
    }
    const [skull] = gradients(marks, SKIN[0])
    const torso = boundsOf([gradients(marks, ROBE[kind])[1]])
    expect(middle(skull).x).toBeGreaterThan(torso.left)
    expect(middle(skull).x).toBeLessThan(torso.right)
    expect(boundsOf([skull]).bottom).toBeGreaterThan(torso.top - scale)
    expect(boundsOf([skull]).bottom).toBeLessThan(torso.top + 4 * scale)
    const legs = fills(marks, TROUSERS)
    const boots = fills(marks, BOOTS)
    expect([legs.length, boots.length]).toEqual([2, 2])
    for (const [index, leg] of legs.entries()) {
      const ankle = between(leg.points[2], leg.points[3])
      const boot = boundsOf([boots[index]])
      expect(ankle.x).toBeGreaterThan(boot.left)
      expect(ankle.x).toBeLessThan(boot.right)
      expect(Math.abs(ankle.y - boot.top)).toBeLessThan(3 * scale)
    }
    const lowest = Math.max(...boots.map((boot) => boundsOf([boot]).bottom))
    expect(lowest).toBeLessThanOrEqual(figure.feetY + 0.6 * scale)
    expect(lowest).toBeGreaterThanOrEqual(figure.feetY - 2 * scale)
  })

  test.each(framesOfKind(kind))('%s: vũ khí nằm trong tay, lộ rõ và nổi bật', (frame) => {
    const marks = paint(kind, frame)
    const grips = marks.filter((mark) => mark.kind === 'stroke' && mark.style === GRIP)
    expect(grips.length).toBeGreaterThan(0)
    const gaps = handsOf(marks).flatMap((hand) => grips.map((grip) => toSegment(middle(hand), grip.points)))
    expect(Math.min(...gaps)).toBeLessThan(2 * scale)
    const samples = sampled(kind, marks)
    expect(samples.filter((mark) => mark?.style === WEAPON[kind]).length / SAMPLES ** 2).toBeGreaterThanOrEqual(12 * scale)
    const near = boundary(samples, figure.width * SAMPLES, WEAPON[kind])
    const clear = near.filter((mark) => Math.abs(luminanceOf(mark.style) - luminanceOf(WEAPON[kind])) >= 30)
    expect(clear.length).toBeGreaterThanOrEqual(near.length * 0.7)
  })
})

describe('sói', () => {
  const figure = figureOf('soi')

  test.each(framesOfKind('soi'))('%s: bốn chân gắn vào thân, có bàn chân, chạm đất', (frame) => {
    const marks = paint('soi', frame)
    const legs = FUR_LEGS.flatMap((fur) => fills(marks, fur).filter((mark) => !mark.round && mark.points.length === 6))
    const paws = fills(marks, PAW).filter((mark) => mark.round)
    expect([legs.length, paws.length]).toEqual([4, 4])
    const [torso] = gradients(marks, '#8a8078')
    const body = boundsOf([torso])
    for (const leg of legs) {
      const hip = between(leg.points[0], leg.points[5])
      expect(hip.x).toBeGreaterThan(body.left)
      expect(hip.x).toBeLessThan(body.right)
      expect(hip.y).toBeGreaterThan(body.top)
      expect(hip.y).toBeLessThan(body.bottom)
      const foot = between(leg.points[2], leg.points[3])
      expect(Math.min(...paws.map((paw) => Math.hypot(middle(paw).x - foot.x, middle(paw).y - foot.y)))).toBeLessThan(2)
    }
    const lowest = Math.max(...paws.map((paw) => boundsOf([paw]).bottom))
    expect(lowest).toBeLessThanOrEqual(figure.feetY + 0.6)
    expect(lowest).toBeGreaterThanOrEqual(figure.feetY - 2)
  })

  test('thân dài hơn cao', () => {
    const { left, right, top, bottom } = boundsOf(paint('soi', 'run-front/0'))
    expect(right - left).toBeGreaterThan((bottom - top) * 1.3)
  })
})

const tallOf = (kind: Kind) => figureOf(kind).tall

function silhouette(kind: Kind, size = 24): boolean[] {
  const marks = paint(kind, 'run-front/0').filter((mark) => mark.kind === 'fill')
  const { left, right, top, bottom } = boundsOf(marks)
  const samples = sampled(kind, marks)
  const columns = figureOf(kind).width * SAMPLES
  const span = Math.max(right - left, bottom - top) / size
  return Array.from({ length: size * size }, (_, index) => {
    const x = (left + right) / 2 + ((index % size) + 0.5 - size / 2) * span
    const y = (top + bottom) / 2 + (Math.floor(index / size) + 0.5 - size / 2) * span
    if (x < left || x > right || y < top || y > bottom) return false
    return samples[Math.floor(y * SAMPLES) * columns + Math.floor(x * SAMPLES)] !== undefined
  })
}

test.each(KINDS.flatMap((first, index) => KINDS.slice(index + 1).map((second) => [first, second] as const)))(
  '%s và %s phân biệt được bằng đường viền dù cùng cỡ',
  (first, second) => {
    const one = silhouette(first)
    const other = silhouette(second)
    const differing = one.filter((solid, index) => solid !== other[index]).length
    expect(differing / one.filter((solid, index) => solid || other[index]).length).toBeGreaterThanOrEqual(0.15)
  },
)

test('cung thủ mảnh hơn thổ phỉ, Trại Chủ to gấp đôi và cầu kỳ hơn', () => {
  const torso = (kind: (typeof HUMANS)[number]) => {
    const { left, right } = boundsOf([gradients(paint(kind, 'run-front/0'), ROBE[kind])[1]])
    return right - left
  }
  expect(torso('cungThu')).toBeLessThan(torso('thoPhi') * 0.95)
  expect(tallOf('traiChu') / tallOf('thoPhi')).toBeGreaterThanOrEqual(1.9)
  const solid = (kind: Kind) => sampled(kind, paint(kind, 'run-front/0')).filter(Boolean).length
  const colours = (kind: Kind) => new Set(paint(kind, 'run-front/0').map((mark) => mark.style)).size
  expect(solid('traiChu')).toBeGreaterThan(solid('thoPhi') * 2.5)
  expect(colours('traiChu')).toBeGreaterThanOrEqual(colours('thoPhi'))
})

test('khung chạy của quái quay vòng 6 khung và lệch pha theo từng con', () => {
  const frames = Array.from({ length: 12 }, (_, step) => enemyFrame({ id: 1 } as Enemy, step / 10 + 0.01))
  expect(new Set(frames).size).toBe(6)
  for (const frame of frames) expect(framesOfKind('thoPhi')).toContain(frame)
  expect(enemyFrame({ id: 2 } as Enemy, 0)).not.toBe(enemyFrame({ id: 1 } as Enemy, 0))
})

function textureScene() {
  const sheets = new Map<string, { customData: object; frames: string[] }>()
  const styles = new Map<string, Set<unknown>>()
  const made: string[] = []
  const scene = {
    textures: {
      exists: (key: string) => sheets.has(key),
      get: (key: string) => sheets.get(key)!,
      remove: (key: string) => sheets.delete(key),
      createCanvas: (key: string) => {
        made.push(key)
        const used = new Set<unknown>()
        styles.set(key, used)
        const context = new Proxy({} as CanvasRenderingContext2D, {
          get: () => () => ({ addColorStop: () => {} }),
          set: (_target, property, value) => {
            if (property === 'fillStyle') used.add(value)
            return true
          },
        })
        const sheet = {
          customData: {},
          frames: [] as string[],
          context,
          add: (name: string) => sheet.frames.push(name),
          refresh: () => {},
        }
        sheets.set(key, sheet)
        return sheet
      },
    },
  } as unknown as Scene
  return { scene, sheets, styles, made }
}

test('đầu trận nướng quái thường đủ năm hành và lâu la khăn vàng, chưa nướng boss, không nướng lại', () => {
  const { scene, sheets, styles, made } = textureScene()

  bakeEnemies(scene)
  bakeEnemies(scene)

  const keys = KINDS.filter((kind) => !isBoss(kind)).flatMap((kind) => ELEMENTS.map((element) => `${kind}-${element}`))
  expect([...sheets.keys()].sort()).toEqual([...keys, 'lauLa'].sort())
  expect(made).toHaveLength(keys.length + 1)
  for (const sheet of sheets.values()) expect(sheet.frames).toHaveLength(6)
  expect(styles.get('soi-thuy')).toContain(SCARF_COLORS.thuy)
  expect(styles.get('lauLa')).toContain('#f0cf78')
})

test('boss chỉ được nướng đúng hành của nó khi đã xuất hiện, một lần', () => {
  const { scene, sheets, made } = textureScene()
  const enemies = [{ kind: 'thoPhi', element: 'kim' }, { kind: 'traiChu', element: 'moc' }] as Enemy[]

  bakeBosses(scene, enemies)
  bakeBosses(scene, enemies)

  expect(made).toEqual(['traiChu-moc'])
  expect(sheets.get('traiChu-moc')!.frames).toHaveLength(6)
})
