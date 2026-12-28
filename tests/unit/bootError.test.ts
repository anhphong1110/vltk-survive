import { describe, expect, test, vi } from 'vitest'
import { createOrExplainWebgl } from '../../src/ui/bootError.ts'

const failure = new Error('frames missing')
const explode = () => {
  throw failure
}

describe('renderer start-up', () => {
  test('returns the renderer when it starts', () => {
    const explain = vi.fn()

    expect(createOrExplainWebgl(() => 'renderer', () => true, explain)).toBe('renderer')
    expect(explain).not.toHaveBeenCalled()
  })

  test('explains a missing WebGL', () => {
    const explain = vi.fn()

    expect(createOrExplainWebgl(explode, () => false, explain)).toBeNull()
    expect(explain).toHaveBeenCalledWith(failure)
  })

  test('lets any other error surface as itself', () => {
    const explain = vi.fn()

    expect(() => createOrExplainWebgl(explode, () => true, explain)).toThrow(failure)
    expect(explain).not.toHaveBeenCalled()
  })
})
