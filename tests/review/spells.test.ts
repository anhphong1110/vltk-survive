import { describe, expect, it } from 'vitest'
import { beats, pickTargets, SPELL_LENGTH, type Spell } from '../../review/truc-lam/spells'

const tip = { x: 100, y: 100 }
const foes = [
  { x: 130, y: 100 },
  { x: 190, y: 110 },
  { x: 160, y: 140 },
  { x: 900, y: 500 },
]
const bolts = (spell: Spell, time: number) =>
  beats(spell, tip, pickTargets(spell, foes, tip), time).filter(b => b.kind === 'bolt')

describe('hai chiêu mẫu', () => {
  it('Thiên Tế Tấn Lôi nối lần lượt từ trượng qua mục tiêu gần nhất trong tầm', () => {
    expect(pickTargets('lienLoi', foes, tip)).toEqual([foes[0], foes[2], foes[1]])
    const first = bolts('lienLoi', 0.02)
    const second = bolts('lienLoi', 0.09)
    expect(first[0]?.from).toEqual(tip)
    expect(second[1]?.from).toEqual(second[0]?.to)
  })

  it('Lôi Động Cửu Thiên đánh từng cột dọc tách rời, không nối mục tiêu', () => {
    const seen = [0.16, 0.27, 0.38].map(t => bolts('thienKiep', t))
    expect(seen.map(b => b.length)).toEqual([1, 1, 1])
    for (const [b] of seen) {
      expect(b?.from.x).toBe(b?.to.x)
      expect(b?.from.y).toBeLessThan(b?.to.y ?? 0)
    }
    expect(beats('thienKiep', tip, foes, SPELL_LENGTH)).toEqual([])
  })
})
