import type { Scene } from 'phaser'
import { bakeRaster } from '../art/bake'
import { SCENERY_ART } from '../art/scenery'
import type { SceneId } from '../data/waves'
import { ARENA } from '../sim/arena'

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

const textureKey = (id: string) => `scenery-${id}`

function createBackdrop(scene: Scene, id: SceneId, depth: number) {
  discardOtherScenes(scene, id)
  const key = textureKey(id)
  bakeRaster(scene, key, () => SCENERY_ART[id].paint(ARENA.w, ARENA.h))
  return scene.add.image(0, 0, key).setOrigin(0).setDepth(depth)
}

function discardOtherScenes(scene: Scene, kept: SceneId): void {
  for (const id of Object.keys(SCENERY_ART)) {
    if (id !== kept && scene.textures.exists(textureKey(id))) scene.textures.remove(textureKey(id))
  }
}
