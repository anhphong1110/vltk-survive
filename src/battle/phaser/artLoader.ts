import { filesOf, type ArtGroup } from '../../art/artGroups.ts'

export interface ArtLoader {
  want(groups: readonly ArtGroup[]): void
  has(group: ArtGroup): boolean
}

export type RequestArt = (files: readonly string[], done: (missing: readonly string[]) => void) => void

export function createArtLoader(request: RequestArt, onArtError: () => void) {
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
      if (missing.length === 0) settle(group, true)
      else request(missing, (stillMissing) => settle(group, stillMissing.length === 0))
    })
  }

  const settle = (group: ArtGroup, complete: boolean) => {
    busy = false
    if (complete) loaded.add(group)
    else {
      failed.add(group)
      onArtError()
    }
    fetchNext()
  }

  return {
    want(groups: readonly ArtGroup[]) {
      wanted = groups
      fetchNext()
    },
    has: (group: ArtGroup) => loaded.has(group),
    commonArrived() {
      loaded.add('common')
      fetchNext()
    },
  } satisfies ArtLoader & { commonArrived(): void }
}
