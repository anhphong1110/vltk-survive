import type { WorldSnapshot } from '../../contracts/snapshot.ts'

export function slotOfEnemy({ enemies }: Readonly<WorldSnapshot>, uid: number): number {
  for (let slot = 0; slot < enemies.count; slot++) {
    if (enemies.uid[slot] === uid) return slot
  }
  return -1
}
