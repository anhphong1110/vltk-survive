import type { Scene } from 'phaser'
import { bakeRaster } from '../art/bake'
import { SCENERY_ART } from '../art/scenery'
import type { SceneId } from '../data/waves'
import { ARENA } from '../sim/arena'
import { drawFloor } from './floor'

export interface Scenery {
  show(id: SceneId): void
}

export function createScenery(scene: Scene, depth: number): Scenery {
  let shown: SceneId | null = null
  let backdrop: { destroy(): void } | null = null

  return {
    show(id) {
      if (id === shown) return
      shown = id
      backdrop?.destroy()
      backdrop = createBackdrop(scene, id, depth)
    },
  }
}

function createBackdrop(scene: Scene, id: SceneId, depth: number) {
  const art = SCENERY_ART[id]
  if (!art) return drawFloor(scene, depth)
  const key = `scenery-${id}`
  bakeRaster(scene, key, () => art.paint(ARENA.w, ARENA.h))
  return scene.add.image(0, 0, key).setOrigin(0).setDepth(depth)
}
