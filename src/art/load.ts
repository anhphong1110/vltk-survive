import type { Scene } from 'phaser'
import { useHeroFrames, type HeroCell } from './figures/hero'
import { SHEETS, CELL } from './figures/foes'
import { BACKDROPS } from './scenery/stage'

export const HERO_FRAMES = 'hero/frames.json'
export const CASTS = 'pilot/casts.png'
export const EFFECT_SHEET = 'effects.png'
export const ICON_SHEET = 'icons.png'

const EFFECT_CELL = 256
const IMAGES = ['hero/upper.png', 'hero/lower.png', 'hero/staff.png', ...Object.values(BACKDROPS).map(({ image }) => image)]
const SPRITESHEETS: [string, number][] = [
  ...Object.values(SHEETS).flatMap(({ art, mask }): [string, number][] => [[art, CELL], [mask, CELL]]),
  [CASTS, EFFECT_CELL],
  [EFFECT_SHEET, EFFECT_CELL],
  [ICON_SHEET, EFFECT_CELL],
]

export function loadArt(scene: Scene): void {
  const url = (key: string) => `${import.meta.env.BASE_URL}assets/art/${key}`
  for (const key of IMAGES) scene.load.image(key, url(key))
  for (const [key, size] of SPRITESHEETS) scene.load.spritesheet(key, url(key), { frameWidth: size, frameHeight: size })
  scene.load.json(HERO_FRAMES, url(HERO_FRAMES))
}

export function prepareArt(scene: Scene): void {
  const frames = scene.cache.json.get(HERO_FRAMES) as Record<string, HeroCell>
  useHeroFrames(frames)
  for (const [key, { sheet, x, y, w, h }] of Object.entries(frames)) scene.textures.get(sheet).add(key, 0, x, y, w, h)
}
