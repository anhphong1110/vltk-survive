import { afterEach, expect, test, vi } from 'vitest'
import { timeOutOnSilence } from '../../src/battle/phaser/idleTimeout.ts'

afterEach(() => vi.restoreAllMocks())

test('gives a request sixty more seconds from each chunk that arrives', () => {
  let now = 1000
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  const listeners: ((...args: unknown[]) => void)[] = []
  const loader = { on: (_: string, listener: (...args: unknown[]) => void) => listeners.push(listener) }
  const request = Object.assign(new EventTarget(), { timeout: 60_000 })
  const file = {
    xhrLoader: null as typeof request | null,
    load() {
      this.xhrLoader = request
    },
  }
  timeOutOnSilence(loader as never)
  listeners.forEach((listener) => listener('hero/lower.png', 'image', loader, file))
  now = 5000
  file.load()

  now = 50_000
  request.dispatchEvent(new Event('progress'))
  expect(request.timeout).toBe(105_000)

  now = 90_000
  request.dispatchEvent(new Event('progress'))
  expect(request.timeout).toBe(145_000)
})
