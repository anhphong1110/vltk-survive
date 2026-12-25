import type { Scene } from 'phaser'
import { SCENES } from '../art/scenery'
import type { SceneId } from '../data/waves'
import { ARENA } from '../sim/arena'

export interface Scenery {
  show(id: SceneId): void
}

const BAKE_SCALE = 2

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
  bakeScene(scene, key, id)
  return scene.add
    .image(0, 0, key)
    .setOrigin(0)
    .setScale(1 / BAKE_SCALE)
    .setDepth(depth)
}

function bakeScene(scene: Scene, key: string, id: SceneId): void {
  if (scene.textures.exists(key)) return
  const art = SCENES[id]
  if (!art) throw new Error(`No scenery for: ${id}`)
  const texture = scene.textures.createCanvas(key, ARENA.w * BAKE_SCALE, ARENA.h * BAKE_SCALE)!
  texture.context.scale(BAKE_SCALE, BAKE_SCALE)
  art.paint(texture.context, ARENA.w, ARENA.h)
  texture.refresh()
}

function discardOtherScenes(scene: Scene, kept: SceneId): void {
  for (const id of Object.keys(SCENES)) {
    if (id !== kept && scene.textures.exists(textureKey(id))) scene.textures.remove(textureKey(id))
  }
}
