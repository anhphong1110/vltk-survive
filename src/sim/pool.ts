export interface Pool<T extends object> {
  take(fields: T): T
  give(item: T): void
}

export function createPool<T extends object>(): Pool<T> {
  const free: T[] = []
  return {
    take(fields) {
      const item = free.pop()
      return item ? Object.assign(item, fields) : fields
    },
    give(item) {
      free.push(item)
    },
  }
}

export function releaseWhere<T extends object>(list: T[], pool: Pool<T>, isSpent: (item: T) => boolean): void {
  let kept = 0
  for (const item of list) {
    if (isSpent(item)) pool.give(item)
    else list[kept++] = item
  }
  list.length = kept
}
