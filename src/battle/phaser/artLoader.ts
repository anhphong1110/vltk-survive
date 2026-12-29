import { filesOf, sectOfGroup, type ArtGroup } from '../../art/artGroups.ts'
import type { ArtState } from '../../shell/battleRenderer.ts'

export interface ArtLoader {
  want(groups: readonly ArtGroup[]): void
  wantAlso(groups: readonly ArtGroup[]): void
  has(group: ArtGroup): boolean
  readonly lostFiles: readonly string[]
}

export type RequestArt = (files: readonly string[], done: (missing: readonly string[]) => void) => void

export function createArtLoader(request: RequestArt, onLoaded: (group: ArtGroup) => void = () => {}) {
  const loaded = new Set<ArtGroup>()
  const failed = new Set<ArtGroup>()
  const lost = new Set<string>()
  let wanted: readonly ArtGroup[] = []
  let busy = false

  const fetchNext = () => {
    if (busy || !loaded.has('common')) return
    const group = wanted.find((each) => !loaded.has(each) && !failed.has(each))
    if (!group) return
    busy = true
    request(filesOf(group), (missing) => {
      if (missing.length === 0 || !wanted.includes(group)) settle(group, missing)
      else request(missing, (stillMissing) => settle(group, stillMissing))
    })
  }

  const settle = (group: ArtGroup, missing: readonly string[]) => {
    busy = false
    if (missing.length === 0) {
      loaded.add(group)
      filesOf(group).forEach((file) => lost.delete(file))
      onLoaded(group)
    } else if (wanted.includes(group)) {
      failed.add(group)
      missing.forEach((file) => lost.add(file))
    }
    fetchNext()
  }

  return {
    want(groups: readonly ArtGroup[]) {
      wanted = groups
      failed.clear()
      fetchNext()
    },
    wantAlso(groups: readonly ArtGroup[]) {
      wanted = [...wanted, ...groups]
      fetchNext()
    },
    has: (group: ArtGroup) => loaded.has(group),
    get lostFiles() {
      return [...lost]
    },
    get currentFailed() {
      const scenery = wanted.find((group) => group.startsWith('zone:'))
      return scenery !== undefined && failed.has(scenery)
    },
    get sectState(): ArtState {
      const hero = wanted.find((group) => sectOfGroup(group) !== null)
      if (hero !== undefined && failed.has(hero)) return 'failed'
      return hero !== undefined && loaded.has(hero) ? 'ready' : 'loading'
    },
    commonArrived(missing: readonly string[] = []) {
      missing.forEach((file) => lost.add(file))
      loaded.add('common')
      fetchNext()
    },
  } satisfies ArtLoader & { readonly currentFailed: boolean; readonly sectState: ArtState; commonArrived(missing?: readonly string[]): void }
}
