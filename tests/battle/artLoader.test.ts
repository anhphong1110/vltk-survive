import { describe, expect, test, vi } from 'vitest'
import { filesOf } from '../../src/art/artGroups.ts'
import { createArtLoader } from '../../src/battle/phaser/artLoader.ts'

function fakeLoad() {
  const requests: { files: readonly string[]; done: (missing: readonly string[]) => void }[] = []
  const onArtError = vi.fn()
  const loader = createArtLoader((files, done) => requests.push({ files, done }), onArtError)
  const answer = (missing: readonly string[] = []) => requests.at(-1)!.done(missing)
  const asked = () => requests.map(({ files }) => files)
  return { loader, onArtError, answer, asked }
}

const openLoader = () => {
  const fake = fakeLoad()
  fake.loader.commonArrived()
  return fake
}

describe('art loader', () => {
  test('waits for the common art before asking for a scene', () => {
    const { loader, asked } = fakeLoad()

    loader.want(['common', 'zone:maDien'])
    expect(asked()).toEqual([])
    expect(loader.has('common')).toBe(false)

    loader.commonArrived()

    expect(loader.has('common')).toBe(true)
    expect(asked()).toEqual([filesOf('zone:maDien')])
  })

  test('asks for each group once however often it is wanted', () => {
    const { loader, answer, asked } = openLoader()

    loader.want(['common', 'zone:trucLam'])
    loader.want(['common', 'zone:trucLam'])
    answer()
    loader.want(['common', 'zone:trucLam'])

    expect(asked()).toEqual([filesOf('zone:trucLam')])
    expect(loader.has('zone:trucLam')).toBe(true)
  })

  test('starts the next scene only after the current one is in', () => {
    const { loader, answer, asked } = openLoader()

    loader.want(['common', 'zone:trucLam', 'zone:coTran'])
    expect(asked()).toEqual([filesOf('zone:trucLam')])

    answer()

    expect(asked()).toEqual([filesOf('zone:trucLam'), filesOf('zone:coTran')])
    expect(loader.has('zone:coTran')).toBe(false)
  })

  test('goes to the newest wish once the group in flight is in', () => {
    const { loader, answer, asked } = openLoader()

    loader.want(['common', 'zone:trucLam', 'zone:coTran'])
    loader.want(['common', 'zone:maDien'])
    answer()

    expect(asked()).toEqual([filesOf('zone:trucLam'), filesOf('zone:maDien')])
  })

  test('retries only the failed file, once', () => {
    const { loader, answer, asked, onArtError } = openLoader()
    const [broken] = filesOf('zone:coTran')

    loader.want(['zone:coTran'])
    answer([broken!])
    expect(asked().at(-1)).toEqual([broken])
    expect(onArtError).not.toHaveBeenCalled()
    answer()

    expect(loader.has('zone:coTran')).toBe(true)
    expect(onArtError).not.toHaveBeenCalled()
  })

  test('reports a scene that stays broken once and moves on', () => {
    const { loader, answer, asked, onArtError } = openLoader()
    const [broken] = filesOf('zone:coTran')

    loader.want(['zone:coTran', 'zone:maDien'])
    answer([broken!])
    answer([broken!])
    loader.want(['zone:coTran', 'zone:maDien'])

    expect(asked()).toEqual([filesOf('zone:coTran'), [broken], filesOf('zone:maDien')])
    expect(loader.has('zone:coTran')).toBe(false)
    expect(onArtError).toHaveBeenCalledTimes(1)
  })
})
