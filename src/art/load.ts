import type { Scene } from 'phaser'
import { BOOKS } from './effects/flipbook.ts'
import { sheetFile, VFX_SHEETS, type SheetName } from './effects/vfxSheets.ts'
import { CELL, SHEETS } from './figures/foes.ts'
import { useHeroFrames, type HeroCell } from './figures/hero.ts'
import { artFiles } from './manifest.ts'
import { HERO_FRAMES } from './sheets.ts'

type FrameSize = { frameWidth: number; frameHeight: number }

const FRAME_SIZES: ReadonlyMap<string, FrameSize> = new Map([
  ...Object.values(SHEETS).flatMap(({ art, mask }) =>
    [art, mask].map((key) => [key, { frameWidth: CELL, frameHeight: CELL }] as const)),
  ...Object.values(BOOKS).map(({ key, width, height }) => [key, { frameWidth: width, frameHeight: height }] as const),
  ...Object.entries(VFX_SHEETS).map(([name, { width, height }]) =>
    [sheetFile(name as SheetName), { frameWidth: width, frameHeight: height }] as const),
])

export function loadArt(scene: Scene, files: readonly string[] = artFiles()): void {
  for (const file of files) {
    const url = `${import.meta.env.BASE_URL}assets/art/${file}`
    const frameSize = FRAME_SIZES.get(file)
    if (file === HERO_FRAMES) scene.load.json(file, url)
    else if (frameSize) scene.load.spritesheet(file, url, frameSize)
    else scene.load.image(file, url)
  }
}

export function missingArt(scene: Scene): readonly string[] {
  return artFiles().filter((file) =>
    file === HERO_FRAMES ? !scene.cache.json.exists(file) : !scene.textures.exists(file))
}

export function prepareArt(scene: Scene): void {
  const frames = scene.cache.json.get(HERO_FRAMES) as Record<string, HeroCell>
  useHeroFrames(frames)
  for (const [key, { sheet, x, y, w, h }] of Object.entries(frames)) scene.textures.get(sheet).add(key, 0, x, y, w, h)
}
