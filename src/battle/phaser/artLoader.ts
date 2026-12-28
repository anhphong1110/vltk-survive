import { filesOf, type ArtGroup } from '../../art/artGroups.ts'

export interface ArtLoader {
  want(groups: readonly ArtGroup[]): void
  wantAlso(groups: readonly ArtGroup[]): void
  has(group: ArtGroup): boolean
}

export type RequestArt = (files: readonly string[], done: (missing: readonly string[]) => void) => void

export function createArtLoader(request: RequestArt) {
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
    if (missing.length === 0) loaded.add(group)
    else if (wanted.includes(group)) failed.add(group)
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
      const current = wanted.find((group) => group !== 'common')
      return current !== undefined && failed.has(current)
    },
    commonArrived() {
      loaded.add('common')
      fetchNext()
    },
  } satisfies ArtLoader & { readonly currentFailed: boolean; commonArrived(): void }
}
