import { describe, expect, it } from 'vitest'
import { drawEffect } from '../../review/truc-lam/effect-art'
import { effectTargets, plan, sequence, type Cue } from '../../review/truc-lam/effects'
import { recorder } from './fakes'

const cue = (patch: Partial<Cue>): Cue => ({
  id: 'lienLoi', rank: 1, targets: [], lean: false, reduceFlash: false, ...patch,
})
const nine = Array.from({ length: 9 }, (_, i) => ({ x: i * 30, y: 120 }))
const origin = { x: 0, y: 0 }

describe('hiệu ứng Huyền Lôi', () => {
  it('giảm tải không xóa điểm trúng hay cảnh báo', () => {
    const keys = sequence(cue({ id: 'thienKiep', rank: 10, targets: nine, lean: true, reduceFlash: true }))
    expect(keys.filter(k => k === 'hit')).toHaveLength(9)
    expect(keys.slice(-2)).toEqual(['arrow', 'warning'])
    expect(keys).not.toContain('flash')
    expect(keys).not.toContain('leaf')
  })

  it('sóng đổi tầm ở cấp 4, thêm lớp ở 7, nổ ở 10', () => {
    const keys = ([1, 4, 7, 10] as const).map(rank => sequence(cue({ id: 'loiTrong', rank })))
    expect(keys.map(k => k.find(s => s.startsWith('ring/')))).toEqual(['ring/130', 'ring/165', 'ring/165', 'ring/165'])
    expect(keys.map(k => k.includes('trait'))).toEqual([false, false, true, true])
    expect(keys.map(k => k.includes('burst'))).toEqual([false, false, false, true])
  })

  it('Dư Âm đi kèm cuồng phong, Dẫn Lôi đi kèm phù nổ', () => {
    const echo = sequence(cue({ id: 'duAm', rank: 10 }))
    expect(echo.filter(k => k === 'echo')).toHaveLength(2)
    expect(echo).toContain('ring/165')
    const chain = sequence(cue({ id: 'danLoi', rank: 4, targets: [origin] }))
    expect(chain).toContain('talisman')
    expect(chain.filter(k => k === 'bolt')).toHaveLength(2)
  })

  it('biến thể đổi đường đi của cùng một nhóm địch', () => {
    const far = [{ x: 200, y: 0 }]
    expect(effectTargets('lienLoi', 4, undefined, far, origin)).toEqual([])
    expect(effectTargets('lienLoi', 4, 'lienHoan', far, origin)).toEqual(far)
    const boss = [{ x: 60, y: 0 }]
    expect(effectTargets('lienLoi', 4, 'hoiLoi', boss, origin)).toEqual(Array(5).fill(boss[0]))
    expect(effectTargets('lienLoi', 4, undefined, boss, origin)).toEqual(boss)
    const field = Array.from({ length: 30 }, (_, i) => ({ x: (i % 6) * 40 - 100, y: Math.floor(i / 6) * 40 - 80 }))
    expect(effectTargets('thienKiep', 4, undefined, field, origin)).toHaveLength(9)
    expect(effectTargets('thienKiep', 4, 'muaSet', field, origin)).toHaveLength(14)
    expect(effectTargets('thienKiep', 4, 'truyKich', boss, origin)).toHaveLength(2)
    expect(effectTargets('tranPhu', 4, undefined, field, origin)).toHaveLength(2)
    expect(effectTargets('tranPhu', 4, 'noPhu', field, origin)).toHaveLength(1)
    expect(effectTargets('tranPhu', 4, 'buaBay', field, origin)).toHaveLength(3)
  })

  it('chớp chỉ ở đầu trượng và điểm trúng, không phủ cả màn', () => {
    const anchors = { feet: { x: 100, y: 200 }, tip: { x: 115, y: 170 } }
    const strike = cue({ id: 'thienKiep', targets: nine.slice(0, 3) })
    const parts = plan(strike, anchors)
    const flashes = parts.filter(p => p.key === 'flash')
    expect(flashes.map(p => p.to)).toEqual([anchors.tip, ...nine.slice(0, 3)])
    for (const flash of flashes) {
      const { ctx, calls } = recorder()
      drawEffect(ctx, {}, strike, [flash], flash.delay + 0.01, 'air', anchors)
      expect(calls.filter(c => c.name === 'fillRect')).toEqual([])
      const [x, y, radius] = calls.find(c => c.name === 'arc')!.args as number[]
      expect([x, y]).toEqual([flash.to.x, flash.to.y])
      expect(radius).toBeLessThanOrEqual(40)
    }
    expect(sequence({ ...strike, reduceFlash: true })).not.toContain('flash')
  })

  it('Túy Tiên Tá Cốt đóng dấu từng điểm, biến thể trống đổi bán kính', () => {
    const marked = sequence(cue({ rank: 4, variant: 'loiAn', targets: nine.slice(0, 3) }))
    expect(marked.filter(k => k === 'mark')).toHaveLength(3)
    const ring = (variant: Cue['variant']) =>
      sequence(cue({ id: 'loiTrong', rank: 4, variant })).find(k => k.startsWith('ring/'))
    expect([ring('hutVao'), ring('hoThe')]).toEqual(['ring/198', 'ring/124'])
  })
})
