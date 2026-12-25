import { describe, expect, it } from 'vitest'
import { foeCell, foeKey, type ActorKind } from '../../review/truc-lam/foes'
import { encounter, population, type Aims } from '../../review/truc-lam/gallery/encounter'
import { createShow } from '../../review/truc-lam/gallery/show'
import type { Warning } from '../../review/truc-lam/hazards'
import { createState, HOME, reset } from '../../review/truc-lam/player'
import type { Stage } from '../../review/truc-lam/stage'
import { HOA_DANG, HOA_DANG_RING, isBoss, SONG_SU, VO_DIEN } from '../../src/data/bosses'
import { BELL, ENEMIES, LION } from '../../src/data/enemies'
import { ELEMENTS } from '../../src/data/types'
import { galleryWith } from './fakes'

const KINDS: ActorKind[] = [
  'thoPhi', 'soi', 'cungThu', 'suTuDa', 'chuongNut', 'moGo',
  'traiChu', 'hoaDangNuong', 'songSu', 'voDienTongSu', 'ally',
]

const at = (stage: Stage, time: number, count = 0) => encounter(population(stage, count), time, HOME)
const AWAY = { x: HOME.x - 90, y: HOME.y + 120 }
const geometry = ({ at, angle, size }: Warning) => ({ at, angle, size })

describe('quái, trùm và đồng minh', () => {
  it('mỗi loại và mỗi anh em có một hàng hình riêng đúng hợp đồng', () => {
    expect(foeKey('songSu', 0)).not.toBe(foeKey('songSu', 1))
    expect(foeKey('soi', 1)).toBe(foeKey('soi', 0))
    const cells = [...KINDS.map(k => foeKey(k, 0)), foeKey('songSu', 1)].map(foeCell)
    const rows = (sheet: string) => cells.filter(c => c.sheet === sheet).map(c => c.row).sort()
    expect(rows('foes')).toEqual([0, 1, 2, 3])
    expect(rows('more')).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
  })

  it('quái theo lịch ải và trùm đúng ải', () => {
    const kinds = (stage: Stage) => new Set(population(stage, 60).map(a => a.kind))
    expect(kinds(1)).toEqual(new Set(['thoPhi', 'soi']))
    expect(kinds(14)).toEqual(new Set(Object.keys(ENEMIES)))
    expect(kinds('practice')).toEqual(new Set(Object.keys(ENEMIES)))
    const bosses = (stage: Stage) =>
      population(stage, 12).filter(a => isBoss(a.kind)).map(a => foeKey(a.kind, a.twin))
    expect([4, 5, 10, 15, 20].map(bosses)).toEqual([
      [], ['traiChu'], ['hoaDangNuong'], ['songSu0', 'songSu1'], ['voDienTongSu'],
    ])
    expect(population(15, 12).filter(a => !isBoss(a.kind))).toHaveLength(12)
  })

  it('trùm báo đòn đúng hình, cỡ và số lượng của luật', () => {
    expect(at(5, 0.3).warnings.map(w => w.shape)).toEqual(['circle', 'circle', 'circle'])
    expect(at(5, 1.5).warnings).toEqual([])
    expect(at(10, 0.5).shots).toHaveLength(HOA_DANG_RING.slots - HOA_DANG_RING.missing)
    expect(at(15, SONG_SU.gather + 0.1).warnings.map(w => [w.shape, w.size])).toEqual([
      ['line', SONG_SU.chargeLength],
      ['line', SONG_SU.chargeLength],
    ])
    const arts = ELEMENTS.map((_, i) => at(20, i * VO_DIEN.interval + 0.2))
    expect(arts.map(a => a.actors.find(x => x.kind === 'voDienTongSu')?.element)).toEqual(ELEMENTS)
    expect(arts.map(a => [a.warnings.length, a.warnings[0]?.size ?? 0, a.shots.length])).toEqual([
      [5, 420, 0], [3, 50, 0], [0, 0, 21], [7, 36, 0], [1, 170, 0],
    ])
  })

  it('đòn đã ngắm đứng yên khi Trương Cổ đi, đợt sau mới ngắm lại', () => {
    const cases = [
      { stage: 20, early: 0.1, late: 0.7, next: VO_DIEN.interval * 5 + 0.1 },
      { stage: 20, early: VO_DIEN.interval * 1 + 0.1, late: VO_DIEN.interval * 1 + 0.7, next: VO_DIEN.interval * 6 + 0.1 },
      { stage: 15, early: SONG_SU.gather + 0.1, late: SONG_SU.gather + 0.6, next: SONG_SU.period + SONG_SU.gather + 0.1 },
      { stage: 14, early: 0.05, late: 0.5, next: LION.warning + LION.cooldown + 0.1 },
    ]
    for (const { stage, early, late, next } of cases) {
      const foes = population(stage, 12).filter(a => stage !== 14 || a.kind === 'suTuDa').slice(-2)
      const aims: Aims = new Map()
      const aimed = encounter(foes, early, HOME, aims).warnings
      expect(aimed.length).toBeGreaterThan(0)
      const after = encounter(foes, late, AWAY, aims).warnings
      expect(after.map(geometry), `ải ${stage}`).toEqual(aimed.map(geometry))
      expect(encounter(foes, next, AWAY, aims).warnings.map(geometry)).not.toEqual(aimed.map(geometry))
    }
  })

  it('tên và kim bay thẳng theo hướng đã ngắm', () => {
    for (const stage of [10, 14]) {
      const foes = population(stage, 12).filter(a => a.kind === 'cungThu' || isBoss(a.kind))
      const aims: Aims = new Map()
      const first = encounter(foes, 0.1, HOME, aims).shots
      const later = encounter(foes, 0.6, AWAY, aims).shots
      expect(later.map(s => s.angle)).toEqual(first.map(s => s.angle))
      expect(later.map(s => s.at)).not.toEqual(first.map(s => s.at))
    }
  })

  it('anh em Song Đao lao thẳng dù Trương Cổ né', () => {
    const foes = population(15, 0)
    const aims: Aims = new Map()
    const start = SONG_SU.gather + SONG_SU.warning
    encounter(foes, SONG_SU.gather + 0.1, HOME, aims)
    const runs = [0.2, 0.5].map((t, i) => encounter(foes, start + t, i ? AWAY : HOME, aims).actors)
    foes.forEach((twin, i) => {
      const angles = runs.map(actors => Math.atan2(actors[i]!.at.y - twin.at.y, actors[i]!.at.x - twin.at.x))
      expect(angles[0]).toBeCloseTo(Math.atan2(HOME.y - twin.at.y, HOME.x - twin.at.x))
      expect(angles[1]).toBeCloseTo(angles[0]!)
    })
  })

  it('khe hở vòng kim lệch khỏi Trương Cổ tối đa 60 độ', () => {
    const lady = population(10, 0)
    const toHero = Math.atan2(HOME.y - lady[0]!.at.y, HOME.x - lady[0]!.at.x)
    const step = (Math.PI * 2) / HOA_DANG_RING.slots
    const offsets = Array.from({ length: 8 }, (_, cycle) => {
      const [first] = encounter(lady, cycle * HOA_DANG.interval + 0.1, HOME).shots
      const gapAt = first!.angle - ((HOA_DANG_RING.missing + 1) / 2) * step
      return Math.atan2(Math.sin(gapAt - toHero), Math.cos(gapAt - toHero))
    })
    for (const offset of offsets) expect(Math.abs(offset)).toBeLessThanOrEqual(HOA_DANG_RING.aimSpread)
    expect(Math.max(...offsets) - Math.min(...offsets)).toBeGreaterThan(HOA_DANG_RING.aimSpread)
  })

  it('thiên thạch và bẫy gỗ luôn có một vùng ngay chỗ Trương Cổ', () => {
    for (const element of ['moc', 'hoa'] as const) {
      const turn = ELEMENTS.indexOf(element)
      expect(at(20, turn * VO_DIEN.interval + 0.1).warnings.map(w => w.at)).toContainEqual(HOME)
    }
  })

  it('đặt lại xóa hướng đã ngắm, đổi chiêu thì giữ', () => {
    const gallery = galleryWith({ stage: 20, count: 0 })
    const state = createState()
    Object.assign(state, { loop: false, travel: null })
    const show = createShow(state, gallery)
    const aimed = () =>
      show.moment().scene.warnings.filter(w => w.size === VO_DIEN.kim.length).map(w => w.angle)
    const fromHome = aimed()
    reset(state)
    state.hero = { ...AWAY }
    const fromAway = aimed()
    expect(fromAway).not.toEqual(fromHome)
    state.hero = { ...HOME }
    gallery.config.set({ skill: 'thienKiep', rank: 10, reduceFlash: false, relics: false })
    expect(aimed()).toEqual(fromAway)
    reset(state)
    expect(aimed()).toEqual(fromHome)
    state.hero = { ...AWAY }
    gallery.config.set({ count: 12 })
    expect(aimed()).toEqual(fromAway)
  })

  it('quái thường báo vồ, nổ, tên bắn và vùng trống lệnh', () => {
    const scene = at(14, 0.2, 60)
    expect(scene.warnings.some(w => w.shape === 'line' && w.size === LION.chargeLength)).toBe(true)
    expect(scene.warnings.some(w => w.shape === 'circle' && w.size === BELL.blastRadius)).toBe(true)
    expect(scene.shots.some(s => s.style === 'arrow')).toBe(true)
    expect(scene.auras.length).toBeGreaterThan(0)
    expect(at(1, 0.2, 60).warnings).toEqual([])
  })
})
