import { afterEach, describe, expect, test, vi } from 'vitest'
import { foeArt } from '../../src/art/manifest.ts'
import { HERO_HEIGHT_SU } from '../../src/art/figures/hero.ts'
import { createDamageNumbers, MAX_NUMBERS, type DamageNumbers } from '../../src/battle/draw/damageNumbers.ts'
import { createNumberLabels } from '../../src/battle/phaser/numberLabels.ts'
import type { SimEvent } from '../../src/contracts/simEvents.ts'
import { createWorldSnapshot, type WorldSnapshot } from '../../src/contracts/snapshot.ts'
import { toStage } from '../../src/shell/groundProjection.ts'

const HEAD_GAP = 14
const ORDINARY_HEIGHT = foeArt('enemy:cuocPhi', 'tho').heightSu

const worldWith = (hp = 100): WorldSnapshot => {
  const world = createWorldSnapshot()
  world.tick = 1
  world.hero.hp = hp
  world.hero.x = 200
  world.hero.z = 100
  return world
}

const world = worldWith()

const hit = (enemyUid: number, amount: number, critical = false): SimEvent => ({
  type: 'enemyDamaged',
  enemyUid,
  amount,
  critical,
  element: 'kim',
  skillId: null,
  x: 300,
  z: 140,
})
const heroDamaged = (amount: number, absorbedByShield: number): SimEvent => ({
  type: 'heroDamaged',
  amount,
  absorbedByShield,
  sourceUid: 1,
  source: 'normal',
})
const healed = (amount: number): SimEvent => ({ type: 'heroHealed', amount })

const texts = (numbers: DamageNumbers, nowMs = 0) => numbers.at(nowMs).map(({ text }) => text)

const shownFor = (...events: SimEvent[]) => {
  const numbers = createDamageNumbers()
  for (const event of events) numbers.add(event, world, 0)
  return numbers
}

test('the hero wound still shows when the floor is full of numbers', () => {
  const numbers = createDamageNumbers()
  for (let uid = 1; uid <= 80; uid++) numbers.add(hit(uid, 10), world, 0)
  numbers.add(heroDamaged(25, 0), world, 0)
  const shown = numbers.at(1)
  expect(shown).toHaveLength(40)
  expect(shown.map(({ text }) => text)).toContain('-25')
})

describe('number labels', () => {
  afterEach(() => vi.unstubAllGlobals())

  const fakeScene = () => {
    const writes: string[] = []
    const labels: { text: string; visible: boolean; scene: unknown; updates: boolean[] }[] = []
    const text = () => {
      const updates: boolean[] = []
      const label = {
        text: '',
        visible: true,
        scene: {} as unknown,
        updates,
        style: { color: '#ffffff', update: (recalculate: boolean) => updates.push(recalculate) },
        setText(value: string) {
          writes.push(value)
          label.text = value
          return label
        },
        setColor(value: string) {
          writes.push(value)
          label.style.color = value
          return label
        },
        setVisible(value: boolean) {
          label.visible = value
          return label
        },
        setOrigin: () => label,
        setDepth: () => label,
        setPosition: () => label,
        setAlpha: () => label,
        setScale: () => label,
      }
      labels.push(label)
      return label
    }
    const visible = () => labels.filter((label) => label.visible).map((label) => label.text)
    return { scene: { add: { text } } as never, labels, writes, visible }
  }

  const floating = (text: string, color = '#ffffff') => ({ text, color, x: 0, y: 0, alpha: 1, scale: 1 })

  test('writes on forty ready labels only when their content changes', () => {
    const { scene, labels, writes, visible } = fakeScene()
    const view = createNumberLabels(scene, 3)
    expect(labels).toHaveLength(MAX_NUMBERS)
    expect(visible()).toEqual([])

    const first = floating('12')
    const second = floating('-5', '#ff5a50')
    view.show([first, second])
    view.show([first, second])
    expect(writes).toEqual(['12', '-5', '#ff5a50'])

    view.show([second])
    expect(visible()).toEqual(['-5'])
    expect(writes).toHaveLength(3)

    first.text = '30'
    view.show([second, first])
    expect(visible().sort()).toEqual(['-5', '30'])
    expect(labels).toHaveLength(MAX_NUMBERS)
  })

  const webFont = (result: () => Promise<unknown>) => {
    const load = vi.fn(result)
    vi.stubGlobal('document', { fonts: { load } })
    return load
  }

  const settled = () => new Promise((resolve) => setTimeout(resolve))

  test('measures the labels again once the web font has loaded', async () => {
    const load = webFont(() => Promise.resolve([]))
    const { scene, labels } = fakeScene()

    createNumberLabels(scene, 3)

    expect(load).toHaveBeenCalledWith('500 18px "Be Vietnam Pro", system-ui, sans-serif', 'Đỡ+-0123456789')
    expect(labels.flatMap((label) => label.updates)).toEqual([])
    await settled()
    expect(labels.map((label) => label.updates)).toEqual(Array(MAX_NUMBERS).fill([true]))
  })

  test('measures with the fallback font in a page without the fonts API', () => {
    vi.stubGlobal('document', {})
    const { scene, labels } = fakeScene()

    createNumberLabels(scene, 3)

    expect(labels).toHaveLength(MAX_NUMBERS)
  })

  test('leaves the labels of a destroyed scene alone', async () => {
    webFont(() => Promise.resolve([]))
    const { scene, labels } = fakeScene()
    createNumberLabels(scene, 3)

    for (const label of labels) label.scene = undefined
    await settled()

    expect(labels.flatMap((label) => label.updates)).toEqual([])
  })

  test('keeps the fallback measure when the web font fails', async () => {
    webFont(() => Promise.reject(new Error('offline')))
    const { scene, labels } = fakeScene()

    createNumberLabels(scene, 3)
    await settled()

    expect(labels.flatMap((label) => label.updates)).toEqual([])
  })
})

describe('damage numbers', () => {
  test('foe hits are white above the head, criticals are gold and larger', () => {
    const [plain, critical] = shownFor(hit(1, 12.4), hit(2, 30, true)).at(0)
    const feet = toStage(300, 140)
    expect(plain).toEqual({
      text: '12',
      color: '#ffffff',
      x: feet.x,
      y: feet.y - ORDINARY_HEIGHT - HEAD_GAP,
      alpha: 1,
      scale: 1,
    })
    expect(critical).toMatchObject({ text: '30', color: '#ffe14d' })
    expect(critical!.scale).toBeGreaterThan(1)
  })

  test('a living foe sets the height from its drawn figure', () => {
    const tall = worldWith()
    tall.hostileKinds = ['traiChuHacLam']
    tall.enemies.count = 1
    tall.enemies.uid[0] = 7
    tall.enemies.radius[0] = 100
    const numbers = createDamageNumbers()
    numbers.add(hit(7, 5), tall, 0)
    const height = foeArt('traiChuHacLam', 'kim').heightSu
    expect(height).not.toBe(ORDINARY_HEIGHT)
    expect(numbers.at(0)[0]!.y).toBeCloseTo(toStage(300, 140).y - height - HEAD_GAP)
  })

  test('the hero loses health in red and heals in green above the hero', () => {
    const [wound, heal] = shownFor(heroDamaged(24.6, 0), healed(8)).at(0)
    const feet = toStage(200, 100)
    const above = { x: feet.x, y: feet.y - HERO_HEIGHT_SU - HEAD_GAP }
    expect(wound).toMatchObject({ text: '-25', color: '#ff5a50', ...above })
    expect(heal).toMatchObject({ text: '+8', color: '#7dff8a', ...above })
  })

  test('a blow the shield takes whole reads as blocked', () => {
    expect(texts(shownFor(heroDamaged(0, 18)))).toEqual(['Đỡ'])
    expect(texts(shownFor(heroDamaged(3, 18)))).toEqual(['-3'])
    expect(texts(shownFor(heroDamaged(0, 0)))).toEqual([])
  })

  test('hits on one foe in one tick merge, and a critical part makes the whole critical', () => {
    const numbers = shownFor(hit(1, 10.3), hit(2, 4), hit(1, 10.3, true), hit(1, 1))
    expect(numbers.at(0).map(({ text, color }) => [text, color])).toEqual([
      ['22', '#ffe14d'],
      ['4', '#ffffff'],
    ])
    const later = worldWith()
    later.tick = 2
    numbers.add(hit(1, 10), later, 0)
    expect(texts(numbers)).toEqual(['22', '4', '10'])
  })

  test('foe damage under one half is dropped unless the tick adds it up', () => {
    expect(texts(shownFor(hit(1, 0.4)))).toEqual([])
    expect(texts(shownFor(hit(1, 0.3), hit(1, 0.3)))).toEqual(['1'])
  })

  test('small heals gather until they reach one', () => {
    const numbers = createDamageNumbers()
    numbers.add(healed(0.4), world, 0)
    numbers.add(healed(0.4), world, 0)
    expect(texts(numbers)).toEqual([])
    numbers.add(healed(0.4), world, 0)
    expect(texts(numbers)).toEqual(['+1'])
    numbers.add(healed(0.4), world, 0)
    expect(texts(numbers)).toEqual(['+1'])
  })

  test.each([1.4, 0.6, 2.5])('the heals shown add up to the health regained, %s at a time', (amount) => {
    const numbers = createDamageNumbers()
    for (let count = 0; count < 30; count++) numbers.add(healed(amount), world, 0)
    const shown = texts(numbers).reduce((total, text) => total + Number(text), 0)
    expect(Math.abs(shown - amount * 30)).toBeLessThanOrEqual(1)
  })

  test('a number rises thirty su, fades and leaves after half a second', () => {
    const numbers = createDamageNumbers()
    numbers.add(hit(1, 10), world, 1000)
    const start = numbers.at(1000)[0]!.y
    expect(numbers.at(1250)[0]).toMatchObject({ y: start - 15, alpha: 1 })
    expect(numbers.at(1375)[0]).toMatchObject({ y: start - 22.5, alpha: 0.5 })
    expect(numbers.at(1499)).toHaveLength(1)
    expect(numbers.at(1500)).toEqual([])
  })

  test('reduced motion keeps numbers still while they fade', () => {
    const numbers = createDamageNumbers()
    numbers.add(hit(1, 10), world, 0)
    const still = { reducedMotion: true, graphicsQuality: 'high' } as const
    const start = numbers.at(0, still)[0]!.y
    expect(numbers.at(375, still)[0]).toMatchObject({ y: start, alpha: 0.5 })
  })

  test('low graphics shows only criticals and the hero numbers', () => {
    const numbers = shownFor(hit(1, 10), hit(2, 20, true), heroDamaged(5, 0), healed(6), heroDamaged(0, 4))
    const low = { reducedMotion: false, graphicsQuality: 'low' } as const
    expect(numbers.at(0, low).map(({ text }) => text)).toEqual(['20', '-5', '+6', 'Đỡ'])
    expect(numbers.at(0)).toHaveLength(5)
  })

  test('the oldest ordinary number makes room for a critical', () => {
    const numbers = createDamageNumbers()
    for (let uid = 1; uid <= MAX_NUMBERS; uid++) numbers.add(hit(uid, uid), world, 0)
    numbers.add(hit(90, 90), world, 0)
    numbers.add(hit(91, 91, true), world, 0)
    const shown = texts(numbers)
    expect(shown).toHaveLength(MAX_NUMBERS)
    expect(shown).not.toContain('1')
    expect(shown).not.toContain('90')
    expect(shown).toContain('2')
    expect(shown).toContain('91')
  })

  test('criticals never push out the hero numbers', () => {
    const numbers = createDamageNumbers()
    numbers.add(heroDamaged(25, 0), world, 0)
    for (let uid = 1; uid <= 80; uid++) numbers.add(hit(uid, 10, true), world, 0)
    expect(texts(numbers)).toContain('-25')
    expect(texts(numbers)).toHaveLength(MAX_NUMBERS)
  })

  test('clearing forgets numbers, gathered heals and the tick merge', () => {
    const numbers = shownFor(hit(1, 10), healed(0.6))
    numbers.clear()
    expect(numbers.at(0)).toEqual([])
    numbers.add(healed(0.6), world, 0)
    numbers.add(hit(1, 3), world, 0)
    expect(texts(numbers)).toEqual(['3'])
  })
})
