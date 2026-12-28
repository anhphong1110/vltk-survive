import { expect, test } from 'vitest'
import { WebAudioEngine } from '../../src/audio/engine.ts'
import { FakeAudioContext } from './fakeAudioContext.ts'
import { fakeOfflineContexts } from './fakeOfflineContext.ts'

type Area = 'menuButton' | 'hudButton' | 'slider'

const MATCHES: Record<Area, string[]> = {
  menuButton: ['button'],
  hudButton: ['button', '.hud'],
  slider: [],
}

function element(area: Area) {
  const closest = (selector: string) =>
    selector.split(',').some((part) => MATCHES[area].includes(part.trim())) ? element(area) : null
  return { closest }
}

function click(gestures: EventTarget, area: Area) {
  const event = new Event('click')
  Object.defineProperty(event, 'target', { value: element(area) })
  gestures.dispatchEvent(event)
}

function setup() {
  const gestures = new EventTarget()
  const context = new FakeAudioContext()
  const engine = new WebAudioEngine({
    gestures,
    page: Object.assign(new EventTarget(), { hidden: false }),
    defer: () => {},
    createContext: () => context as unknown as AudioContext,
    createOfflineContext: fakeOfflineContexts().create,
    load: () => Promise.reject(new Error('offline')),
  })
  gestures.dispatchEvent(new Event('pointerdown'))
  return { gestures, context, engine }
}

test('every menu button clicks', () => {
  const { gestures, context } = setup()
  click(gestures, 'menuButton')
  context.currentTime = 1
  click(gestures, 'menuButton')
  expect(context.shots).toHaveLength(2)
})

test.each(['hudButton', 'slider'] as const)('a %s makes no click', (area) => {
  const { gestures, context } = setup()
  click(gestures, area)
  expect(context.shots).toHaveLength(0)
})

test('stops clicking once disposed', () => {
  const { gestures, context, engine } = setup()
  engine.dispose()
  click(gestures, 'menuButton')
  expect(context.shots).toHaveLength(0)
})
