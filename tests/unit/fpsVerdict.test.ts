import { describe, expect, test } from 'vitest'
import { fpsFailures } from '../../tools/check-browser/fpsVerdict.mjs'

const RULES = { minFps: 58, needsFlames: true }
const healthy = { fps: 60, leanFrames: 0, flames: { min: 0, max: 40 } }

describe('the fps gate', () => {
  test('passes a fast run that never ran lean and drew flames', () => {
    expect(fpsFailures(healthy, RULES)).toEqual([])
  })

  test.each([
    ['is slow', { fps: 57.9 }],
    ['ran lean on a single frame, however fast the average', { leanFrames: 1 }],
    ['never drew a flame', { flames: { min: 0, max: 0 } }],
  ])('fails a run that %s', (_name, run) => {
    expect(fpsFailures({ ...healthy, ...run }, RULES)).toHaveLength(1)
  })

  test('asks no flames of a run without a fire weapon', () => {
    const run = { ...healthy, flames: { min: 0, max: 0 } }

    expect(fpsFailures(run, { ...RULES, needsFlames: false })).toEqual([])
  })
})
