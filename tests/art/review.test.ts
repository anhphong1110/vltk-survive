import { describe, expect, test, vi } from 'vitest'
import { EFFECT_ITEMS, reviewItems, type ReviewItem } from '../../review/src/catalog.ts'
import { createEffectScene } from '../../review/src/effectScene.ts'
import { createFeedback, FEEDBACK_KEY } from '../../review/src/feedback.ts'
import { markControl } from '../../review/src/marks.ts'
import { ICON_IDS, type IconGroup } from '../../src/art/iconIndex.ts'
import { BOSSES } from '../../src/contracts/enemies.ts'
import { LEGENDARY_EFFECTS } from '../../src/contracts/gear.ts'
import { ALL_ENEMIES } from '../../src/data/roster.ts'
import { ALL_SKILL_SPECS } from '../../src/data/skills/catalog.ts'
import { DISTINCT_LOOKS, eventClips } from './reviewLooks.ts'
import { watch, type Watched } from './reviewStage.ts'

const items = reviewItems()
const idsIn = (section: ReviewItem['section']) => items.filter((item) => item.section === section).map(({ id }) => id)

describe('the things to review', () => {
  test('has both heroes and every foe and boss', () => {
    expect(idsIn('heroes')).toEqual(['hero:huyenLoi', 'hero:lietHoa'])
    expect(idsIn('foes')).toEqual([...ALL_ENEMIES.map(({ id }) => id), ...BOSSES].map((kind) => `foe:${kind}`))
  })

  test('has the 24 skills with their 36 variants, the legendaries and the sets', () => {
    const variants = ALL_SKILL_SPECS.flatMap((spec) => (spec.kind === 'buff' ? [] : spec.variants))
    expect(ALL_SKILL_SPECS).toHaveLength(24)
    expect(variants).toHaveLength(36)
    expect(idsIn('effects').sort()).toEqual([
      ...ALL_SKILL_SPECS.map(({ id }) => `skill:${id}`),
      ...variants.map(({ id }) => `skill:${id}`),
      ...LEGENDARY_EFFECTS.map((id) => `legendary:${id}`),
      'set:thienLoi',
      'set:huyenVu',
    ].sort())
  })

  test('has the five scenes and every icon', () => {
    expect(idsIn('zones').sort()).toEqual(
      ['coTran', 'maDien', 'trucLam', 'trucLamDem', 'tuyetSon'].map((scene) => `zone:${scene}`))
    const icons = (Object.keys(ICON_IDS) as IconGroup[])
      .flatMap((group) => ICON_IDS[group].map((id) => `icon:${group}/${id}`))
    expect(idsIn('icons').sort()).toEqual(icons.sort())
  })

  test('names each thing once, in Vietnamese', () => {
    expect(new Set(items.map(({ id }) => id)).size).toBe(items.length)
    for (const { section, id, name } of items) {
      expect(name, id).toBeTruthy()
      expect(id, section).not.toContain(name)
    }
    const twins = items.map(({ section, name }) => `${section} ${name}`)
    expect(new Set(twins).size).toBe(items.length)
  })
})

function memoryStorage() {
  const saved = new Map<string, string>()
  return {
    saved,
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => void saved.set(key, value),
  }
}

const blockedStorage = {
  getItem: (): never => { throw new Error('blocked') },
  setItem: (): never => { throw new Error('blocked') },
}

describe('the feedback', () => {
  test('copies one line for each marked thing, with or without a note', () => {
    const feedback = createFeedback(memoryStorage(), items)
    feedback.set('zone:trucLam', { marked: true, note: 'tre hơi tối' })
    feedback.set('hero:huyenLoi', { marked: true, note: '' })
    feedback.set('hero:lietHoa', { marked: false, note: 'đẹp rồi' })

    expect(feedback.text()).toBe(
      'Nhân vật · Trương Cổ: \nCảnh · Trúc Lâm Hắc Phong: tre hơi tối')
  })

  test('keeps a note that spans lines on its own line', () => {
    const feedback = createFeedback(memoryStorage(), items)
    feedback.set('hero:huyenLoi', { marked: true, note: 'tay ngắn\n  chân dài\n' })

    expect(feedback.text()).toBe('Nhân vật · Trương Cổ: tay ngắn chân dài')
  })

  test('remembers the marks under its own key only', () => {
    const storage = memoryStorage()
    createFeedback(storage, items).set('hero:huyenLoi', { marked: true, note: 'sửa áo' })

    expect([...storage.saved.keys()]).toEqual([FEEDBACK_KEY])
    expect(FEEDBACK_KEY).toBe('voNhanReview')
    expect(createFeedback(storage, items).of('hero:huyenLoi')).toEqual({ marked: true, note: 'sửa áo' })
  })

  test('still works when the browser blocks storage or holds something else', () => {
    const garbled = memoryStorage()
    garbled.saved.set(FEEDBACK_KEY, '{"hero:huyenLoi":5')
    for (const storage of [blockedStorage, garbled, null]) {
      const feedback = createFeedback(storage, items)
      feedback.set('hero:huyenLoi', { marked: true, note: 'x' })
      expect(feedback.text()).toBe('Nhân vật · Trương Cổ: x')
    }
  })

  test('warns when a note cannot be saved', () => {
    const shown = (storage: Parameters<typeof createFeedback>[0]) => {
      const copied = { textContent: '' }
      const inputs: (() => void)[] = []
      vi.stubGlobal('document', {
        createElement: () => ({
          append: () => {},
          addEventListener: (_type: string, run: () => void) => void inputs.push(run),
        }),
        querySelector: () => copied,
      })
      markControl(createFeedback(storage, items), items[0]!)
      inputs[0]!()
      vi.unstubAllGlobals()
      return copied.textContent
    }
    const warning = 'Trình duyệt không lưu được ghi chú. Hãy chép góp ý trước khi đóng trang.'

    expect(shown(memoryStorage())).toBe('')
    expect(shown(blockedStorage)).toBe(warning)
    expect(shown(null)).toBe(warning)
  })
})

describe('the effect stage', () => {
  const HALF_A_MINUTE = 30 * 60

  const PULL_REACH_SU = 100

  test.each(EFFECT_ITEMS)('$id goes off again and again on foes that hold their ground', ({ play }) => {
    const scene = createEffectScene(play)
    const standing = scene.foes()
    let furthest = 0
    for (let tick = 0; tick < HALF_A_MINUTE; tick += 1) {
      scene.advance(1 / 60, () => {})
      scene.foes().forEach(({ x, z }, index) => {
        furthest = Math.max(furthest, Math.hypot(x - standing[index]!.x, z - standing[index]!.z))
      })
    }

    expect(scene.triggers).toBeGreaterThanOrEqual(2)
    expect(furthest).toBeLessThan(PULL_REACH_SU)
    expect(scene.foes().map(({ kind }) => kind)).toEqual(standing.map(({ kind }) => kind))
  })
})

describe('what sets each effect apart', () => {
  const watched = new Map<string, Watched[]>()
  const watchOnce = (id: string) => watched.get(id) ?? watched.set(id, watch(id)).get(id)!

  test.each(DISTINCT_LOOKS)('%s shows %s again and again', (id, _look, shows) => {
    expect(shows(watchOnce(id))).toBeGreaterThanOrEqual(2)
  })

  const DRAWN_BY_GEAR = EFFECT_ITEMS.filter(({ play }) =>
    play.kind !== 'skill' && !(play.kind === 'legendary' && play.effectId === 'doanHonDao'))

  test.each(DRAWN_BY_GEAR)('$id draws something when it goes off', ({ id, play }) => {
    const type = play.kind === 'set' ? 'setTriggered' : 'legendaryTriggered'
    expect(eventClips(type, 1)(watchOnce(id))).toBeGreaterThanOrEqual(2)
  })
})
