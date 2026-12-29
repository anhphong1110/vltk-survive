import { filesOf, sectOfGroup, type ArtGroup } from '../../art/artGroups.ts'
import type { ArtState } from '../../shell/battleRenderer.ts'

export interface ArtLoader {
  want(groups: readonly ArtGroup[]): void
  wantAlso(groups: readonly ArtGroup[]): void
  has(group: ArtGroup): boolean
}

export type RequestArt = (files: readonly string[], done: (missing: readonly string[]) => void) => void

export function createArtLoader(request: RequestArt, onLoaded: (group: ArtGroup) => void = () => {}) {
  const loaded = new Set<ArtGroup>()
  const failed = new Set<ArtGroup>()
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
      onLoaded(group)
    } else if (wanted.includes(group)) failed.add(group)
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
    get currentFailed() {
      const scenery = wanted.find((group) => group.startsWith('zone:'))
      return scenery !== undefined && failed.has(scenery)
    },
    get sectState(): ArtState {
      const hero = wanted.find((group) => sectOfGroup(group) !== null)
      if (hero !== undefined && failed.has(hero)) return 'failed'
      return hero !== undefined && loaded.has(hero) ? 'ready' : 'loading'
    },
    commonArrived() {
      loaded.add('common')
      fetchNext()
    },
  } satisfies ArtLoader & { readonly currentFailed: boolean; readonly sectState: ArtState; commonArrived(): void }
}
