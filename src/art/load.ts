import type { Scene } from 'phaser'
import { filesOf, sectOfGroup, type ArtGroup } from './artGroups.ts'
import { BOOKS } from './effects/flipbook.ts'
import { sheetFile, VFX_SHEETS, type SheetName } from './effects/vfxSheets.ts'
import { CELL, SHEETS } from './figures/foes.ts'
import foeFrames from './foes/frames.json'
import { foeSheetFiles, type FoeName } from './foes/sheetFiles.ts'
import type { HeroFrames } from './figures/hero.ts'
import { useHeroFrames } from './figures/heroArt.ts'
import { HERO_FILES } from './sheets.ts'

type FrameSize = { frameWidth: number; frameHeight: number }

const square = (size: number): FrameSize => ({ frameWidth: size, frameHeight: size })

const FRAME_SIZES: ReadonlyMap<string, FrameSize> = new Map([
  ...Object.values(SHEETS).flatMap(({ art, mask }) => [art, mask].map((key) => [key, square(CELL)] as const)),
  ...Object.entries(foeFrames).flatMap(([name, { cell }]) =>
    foeSheetFiles(name as FoeName).map((key) => [key, square(cell)] as const)),
  ...Object.values(BOOKS).map(({ key, width, height }) => [key, { frameWidth: width, frameHeight: height }] as const),
  ...Object.entries(VFX_SHEETS).map(([name, { width, height }]) =>
    [sheetFile(name as SheetName), { frameWidth: width, frameHeight: height }] as const),
])

const isData = (file: string) => file.endsWith('.json')

export function loadArt(scene: Scene, files: readonly string[] = filesOf('common')): void {
  for (const file of files) {
    const url = `${import.meta.env.BASE_URL}assets/art/${file}`
    const frameSize = FRAME_SIZES.get(file)
    if (isData(file)) scene.load.json(file, url)
    else if (frameSize) scene.load.spritesheet(file, url, frameSize)
    else scene.load.image(file, url)
  }
}

export function missingArt(scene: Scene, files: readonly string[] = filesOf('common')): readonly string[] {
  return files.filter((file) =>
    isData(file) ? !scene.cache.json.exists(file) : !scene.textures.exists(file))
}

export function prepareGroup(scene: Scene, group: ArtGroup): void {
  const sect = sectOfGroup(group)
  if (!sect) return
  const frames = useHeroFrames(sect, scene.cache.json.get(HERO_FILES[sect].frames) as HeroFrames)
  for (const [key, { sheet, x, y, w, h }] of Object.entries(frames)) scene.textures.get(sheet).add(key, 0, x, y, w, h)
}

export function releaseArt(
  scene: Scene,
  files: readonly string[],
  painters: readonly { forget(textures: ReadonlySet<string>): void }[],
): void {
  const released = new Set(files)
  const fileOfTexture = (key: string) => key.split('#')[0]!
  const textures = new Set(scene.textures.getTextureKeys().filter((key) => released.has(fileOfTexture(key))))
  painters.forEach((painter) => painter.forget(textures))
  textures.forEach((key) => scene.textures.remove(key))
}
