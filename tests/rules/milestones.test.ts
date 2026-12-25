import { describe, expect, it } from 'vitest'
import { CHARACTERS } from '../../src/data/characters'
import { MILESTONES, STARTING_CHARACTERS } from '../../src/data/milestones'
import { applyEvent, createProgress, type RunEvent } from '../../src/rules/milestones'

const unlockedBy = (event: RunEvent) => applyEvent(createProgress(), event).newlyUnlocked

describe('createProgress', () => {
  it('starts with the three starting characters and default settings', () => {
    expect(createProgress()).toEqual({
      version: 3,
      relics: [],
      foundGear: [],
      firstFullSet: {},
      kills: 0,
      bestWave: { chinhTong: 0, dungHop: 0, loanVo: 0 },
      wins: {},
      unlocked: ['truongCo', 'bachSuong', 'lucTranNhac'],
      settings: { reduceFlash: false, screenShake: true, music: 0.6, sfx: 0.8 },
    })
  })

  it('has a milestone for every character that does not start unlocked', () => {
    const covered = [...STARTING_CHARACTERS, ...MILESTONES.map((milestone) => milestone.characterId)]
    expect(covered.sort()).toEqual(CHARACTERS.map((character) => character.id).sort())
  })
})

describe('unlock conditions', () => {
  it('unlocks hongLac at 1000 cumulative kills', () => {
    const almost = applyEvent(createProgress(), { type: 'kills', count: 999 })
    expect(almost.newlyUnlocked).toEqual([])
    const reached = applyEvent(almost.progress, { type: 'kills', count: 1 })
    expect(reached.progress.kills).toBe(1000)
    expect(reached.newlyUnlocked).toEqual(['hongLac'])
    expect(reached.progress.unlocked).toContain('hongLac')
  })

  it.each([
    [5, 'toYen', []],
    [10, 'macThanhDang', ['toYen']],
    [15, 'haiTrieu', ['toYen', 'macThanhDang']],
  ])('unlocks at wave %i: %s', (wave, characterId, earlier) => {
    expect(unlockedBy({ type: 'waveCleared', wave: wave - 1, mode: 'dungHop' })).toEqual(earlier)
    expect(unlockedBy({ type: 'waveCleared', wave, mode: 'dungHop' })).toEqual([...earlier, characterId])
  })

  it('unlocks aLinh on a rank 10 skill', () => {
    expect(unlockedBy({ type: 'ranked', level: 9 })).toEqual([])
    expect(unlockedBy({ type: 'ranked', level: 10 })).toEqual(['aLinh'])
  })

  it('unlocks doanLiet on a boss kill below 30% health', () => {
    expect(unlockedBy({ type: 'bossKilled', hpRatio: 0.3 })).toEqual([])
    expect(unlockedBy({ type: 'bossKilled', hpRatio: 0.29 })).toEqual(['doanLiet'])
  })

  it('unlocks saMan on a won run', () => {
    expect(unlockedBy({ type: 'won', characterId: 'bachSuong', mode: 'chinhTong' })).toEqual(['saMan'])
  })

  it('does not report an unlocked character again', () => {
    const first = applyEvent(createProgress(), { type: 'ranked', level: 10 })
    const second = applyEvent(first.progress, { type: 'ranked', level: 10 })
    expect(second.newlyUnlocked).toEqual([])
    expect(second.progress.unlocked.filter((id) => id === 'aLinh')).toHaveLength(1)
  })
})

describe('applyEvent records', () => {
  it('only raises the best wave of the mode played', () => {
    const high = applyEvent(createProgress(), { type: 'waveCleared', wave: 8, mode: 'loanVo' })
    const low = applyEvent(high.progress, { type: 'waveCleared', wave: 3, mode: 'loanVo' })
    expect(low.progress.bestWave).toEqual({ chinhTong: 0, dungHop: 0, loanVo: 8 })
  })

  it('records each won mode once per character', () => {
    const events: RunEvent[] = [
      { type: 'won', characterId: 'bachSuong', mode: 'chinhTong' },
      { type: 'won', characterId: 'bachSuong', mode: 'chinhTong' },
      { type: 'won', characterId: 'bachSuong', mode: 'loanVo' },
      { type: 'won', characterId: 'truongCo', mode: 'dungHop' },
    ]
    const progress = events.reduce((current, event) => applyEvent(current, event).progress, createProgress())
    expect(progress.wins).toEqual({ bachSuong: ['chinhTong', 'loanVo'], truongCo: ['dungHop'] })
  })

  it('never changes its input', () => {
    const input = applyEvent(createProgress(), { type: 'won', characterId: 'bachSuong', mode: 'chinhTong' }).progress
    const snapshot = structuredClone(input)
    applyEvent(input, { type: 'kills', count: 5000 })
    applyEvent(input, { type: 'waveCleared', wave: 20, mode: 'chinhTong' })
    applyEvent(input, { type: 'won', characterId: 'bachSuong', mode: 'loanVo' })
    expect(input).toEqual(snapshot)
  })
})
