import { describe, expect, it } from 'vitest'
import { foeCell, foeKey, type ActorKind } from '../../review/truc-lam/foes'
import { encounter, population } from '../../review/truc-lam/gallery/encounter'
import { HOME } from '../../review/truc-lam/player'
import type { Stage } from '../../review/truc-lam/stage'
import { HOA_DANG_RING, isBoss, SONG_SU, VO_DIEN } from '../../src/data/bosses'
import { BELL, ENEMIES, LION } from '../../src/data/enemies'
import { ELEMENTS } from '../../src/data/types'

const KINDS: ActorKind[] = [
  'thoPhi', 'soi', 'cungThu', 'suTuDa', 'chuongNut', 'moGo',
  'traiChu', 'hoaDangNuong', 'songSu', 'voDienTongSu', 'ally',
]

const at = (stage: Stage, time: number, count = 0) => encounter(population(stage, count), time, HOME)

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

  it('quái thường báo vồ, nổ, tên bắn và vùng trống lệnh', () => {
    const scene = at(14, 0.2, 60)
    expect(scene.warnings.some(w => w.shape === 'line' && w.size === LION.chargeLength)).toBe(true)
    expect(scene.warnings.some(w => w.shape === 'circle' && w.size === BELL.blastRadius)).toBe(true)
    expect(scene.shots.some(s => s.style === 'arrow')).toBe(true)
    expect(scene.auras.length).toBeGreaterThan(0)
    expect(at(1, 0.2, 60).warnings).toEqual([])
  })
})
