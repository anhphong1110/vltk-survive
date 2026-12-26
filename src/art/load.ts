import type { Scene } from 'phaser'
import { useHeroFrames, type HeroCell } from './figures/hero'
import { SHEETS, CELL } from './figures/foes'
import { BACKDROPS } from './scenery/stage'
import { BOOKS } from './effects/flipbook'
import { EFFECT_SHEET, HERO_FRAMES, ICON_SHEET } from './sheets'

const EFFECT_CELL = 256
const IMAGES = ['hero/upper.png', 'hero/lower.png', 'hero/staff.png', ...Object.values(BACKDROPS).map(({ image }) => image)]
const SPRITESHEETS = new Map<string, [width: number, height: number]>([
  ...Object.values(SHEETS).flatMap(({ art, mask }) => [art, mask].map((key) => [key, [CELL, CELL]] as const)),
  ...Object.values(BOOKS).map(({ key, width, height }) => [key, [width, height]] as const),
  [EFFECT_SHEET, [EFFECT_CELL, EFFECT_CELL]],
  [ICON_SHEET, [EFFECT_CELL, EFFECT_CELL]],
] as [string, [number, number]][])

export function loadArt(scene: Scene): void {
  const url = (key: string) => `${import.meta.env.BASE_URL}assets/art/${key}`
  for (const key of IMAGES) scene.load.image(key, url(key))
  for (const [key, [frameWidth, frameHeight]] of SPRITESHEETS) scene.load.spritesheet(key, url(key), { frameWidth, frameHeight })
  scene.load.json(HERO_FRAMES, url(HERO_FRAMES))
}

export function prepareArt(scene: Scene): void {
  const frames = scene.cache.json.get(HERO_FRAMES) as Record<string, HeroCell>
  useHeroFrames(frames)
  for (const [key, { sheet, x, y, w, h }] of Object.entries(frames)) scene.textures.get(sheet).add(key, 0, x, y, w, h)
}
