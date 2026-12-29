import { describe, expect, test } from 'vitest'
import { filesOf, type ArtGroup } from '../../src/art/artGroups.ts'
import { createArtLoader } from '../../src/battle/phaser/artLoader.ts'

function fakeLoad() {
  const requests: { files: readonly string[]; done: (missing: readonly string[]) => void }[] = []
  const arrived: ArtGroup[] = []
  const loader = createArtLoader((files, done) => requests.push({ files, done }), (group) => arrived.push(group))
  const answer = (missing: readonly string[] = []) => requests.at(-1)!.done(missing)
  const asked = () => requests.map(({ files }) => files)
  return { loader, answer, asked, arrived }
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
    const { loader, answer, asked } = openLoader()
    const [broken] = filesOf('zone:coTran')

    loader.want(['common', 'zone:coTran'])
    answer([broken!])
    expect(asked().at(-1)).toEqual([broken])
    expect(loader.currentFailed).toBe(false)
    answer()

    expect(loader.has('zone:coTran')).toBe(true)
    expect(loader.currentFailed).toBe(false)
  })

  test('reports a scene that stays broken and moves on', () => {
    const { loader, answer, asked } = openLoader()
    const [broken] = filesOf('zone:coTran')

    loader.want(['common', 'zone:coTran', 'zone:maDien'])
    answer([broken!])
    answer([broken!])

    expect(asked()).toEqual([filesOf('zone:coTran'), [broken], filesOf('zone:maDien')])
    expect(loader.has('zone:coTran')).toBe(false)
    expect(loader.currentFailed).toBe(true)
  })

  test('names the files that never arrived, until a later try brings them', () => {
    const { loader, answer } = fakeLoad()
    const [broken] = filesOf('zone:coTran')
    loader.commonArrived(['vfx.png'])
    loader.want(['common', 'zone:coTran'])
    answer([broken!])
    expect(loader.lostFiles).toEqual(['vfx.png'])
    answer([broken!])
    expect(loader.lostFiles).toEqual(['vfx.png', broken])

    loader.want(['common', 'zone:coTran'])
    answer()

    expect(loader.lostFiles).toEqual(['vfx.png'])
  })

  test('tries a broken scene again when the next wave asks for it', () => {
    const { loader, answer, asked } = openLoader()
    const [broken] = filesOf('zone:coTran')
    loader.want(['common', 'zone:coTran'])
    answer([broken!])
    answer([broken!])

    loader.want(['common', 'zone:coTran'])

    expect(asked()).toEqual([filesOf('zone:coTran'), [broken], filesOf('zone:coTran')])
    expect(loader.currentFailed).toBe(false)
    answer([broken!])
    answer([broken!])
    expect(asked()).toHaveLength(4)
    expect(loader.currentFailed).toBe(true)
  })

  test('reports only the scene the current wave stands in', () => {
    const { loader, answer } = openLoader()
    const [broken] = filesOf('zone:coTran')

    loader.want(['common', 'zone:trucLam', 'zone:coTran'])
    answer()
    answer([broken!])
    answer([broken!])
    expect(loader.currentFailed).toBe(false)

    loader.want(['common', 'zone:maDien'])
    expect(loader.currentFailed).toBe(false)
  })

  test('fetches the scenes added ahead after the current one', () => {
    const { loader, answer, asked } = openLoader()
    const [broken] = filesOf('zone:coTran')

    loader.want(['common', 'zone:trucLam'])
    loader.wantAlso(['zone:coTran'])
    expect(asked()).toEqual([filesOf('zone:trucLam')])
    answer()
    answer([broken!])
    answer([broken!])

    expect(asked()).toEqual([filesOf('zone:trucLam'), filesOf('zone:coTran'), [broken]])
    expect(loader.currentFailed).toBe(false)
  })

  test('does not try a broken scene again when scenes are added ahead', () => {
    const { loader, answer, asked } = openLoader()
    const [broken] = filesOf('zone:coTran')
    loader.want(['common', 'zone:coTran'])
    answer([broken!])
    answer([broken!])

    loader.wantAlso(['zone:maDien'])

    expect(asked()).toEqual([filesOf('zone:coTran'), [broken], filesOf('zone:maDien')])
    expect(loader.currentFailed).toBe(true)
  })

  test('drops the retry of a scene no longer wanted and fetches the current one', () => {
    const { loader, answer, asked } = openLoader()
    const [broken] = filesOf('zone:coTran')
    loader.want(['common', 'zone:coTran'])
    loader.want(['common', 'zone:maDien'])

    answer([broken!])

    expect(asked()).toEqual([filesOf('zone:coTran'), filesOf('zone:maDien')])
    expect(loader.has('zone:coTran')).toBe(false)
    expect(loader.currentFailed).toBe(false)
  })

  test('forgets the failed retry of a scene that left while it was in flight', () => {
    const { loader, answer, asked } = openLoader()
    const [broken] = filesOf('zone:coTran')
    loader.want(['common', 'zone:coTran'])
    answer([broken!])
    loader.want(['common', 'zone:maDien'])

    answer([broken!])
    expect(asked().at(-1)).toEqual(filesOf('zone:maDien'))
    answer()
    loader.want(['common', 'zone:coTran'])

    expect(asked().at(-1)).toEqual(filesOf('zone:coTran'))
    expect(loader.currentFailed).toBe(false)
  })

  test('is loading until the played hero is in, then ready', () => {
    const { loader, answer, arrived } = openLoader()

    loader.want(['common', 'sect:lietHoa', 'zone:trucLam'])
    loader.wantAlso(['sect:huyenLoi'])
    expect(loader.sectState).toBe('loading')
    answer()

    expect(loader.sectState).toBe('ready')
    expect(arrived).toEqual(['sect:lietHoa'])
  })

  test('waits again when the next run plays the other sect', () => {
    const { loader, answer } = openLoader()
    loader.want(['common', 'sect:huyenLoi'])
    answer()

    loader.want(['common', 'sect:lietHoa'])

    expect(loader.sectState).toBe('loading')
  })

  test('fails on a hero that stays broken, without calling it missing scenery', () => {
    const { loader, answer, arrived } = openLoader()
    const [broken] = filesOf('sect:lietHoa')

    loader.want(['common', 'sect:lietHoa', 'zone:trucLam'])
    answer([broken!])
    answer([broken!])

    expect(loader.sectState).toBe('failed')
    expect(loader.currentFailed).toBe(false)
    expect(arrived).toEqual([])
  })

  test('keeps the played hero ready when the prefetched one breaks, and fetches that one again once picked', () => {
    const { loader, answer, asked } = openLoader()
    const [broken] = filesOf('sect:huyenLoi')
    loader.want(['common', 'sect:lietHoa'])
    loader.wantAlso(['sect:huyenLoi'])
    answer()
    answer([broken!])
    answer([broken!])
    expect(loader.sectState).toBe('ready')

    loader.want(['common', 'sect:huyenLoi'])

    expect(loader.sectState).toBe('loading')
    expect(asked()).toHaveLength(4)
    expect(asked().at(-1)).toEqual(filesOf('sect:huyenLoi'))
  })

  test('reports broken scenery however the hero fares', () => {
    const { loader, answer } = openLoader()
    const [broken] = filesOf('zone:coTran')

    loader.want(['common', 'sect:huyenLoi', 'zone:coTran'])
    answer()
    answer([broken!])
    answer([broken!])

    expect(loader.sectState).toBe('ready')
    expect(loader.currentFailed).toBe(true)
  })
})
