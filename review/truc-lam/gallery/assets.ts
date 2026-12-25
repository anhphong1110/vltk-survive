import { decodeImages } from '../dom'
import type { Images } from '../stage'

const URLS = import.meta.glob<string>('../assets/**/*.{png,webp}', { eager: true, query: '?inline', import: 'default' })

const SOURCES = import.meta.glob<Record<string, unknown>>('../assets/sources.json', { eager: true, import: 'default' })

const SIZES: Record<string, [number, number] | null> = {
  'hero/upper.png': null,
  'hero/lower.png': null,
  'hero/staff.png': null,
  'stage/day.webp': null,
  'stage/night.webp': null,
  'stage/town.webp': [1920, 1080],
  'stage/snow.webp': [1920, 1080],
  'stage/foes.png': [960, 640],
  'stage/accents.png': [960, 640],
  'stage/more.png': [960, 1280],
  'stage/more-accents.png': [960, 1280],
  'pilot/baseline.png': null,
  'pilot/nostalgia.png': null,
  'pilot/casts.png': [768, 512],
  'icons.png': [1792, 1536],
  'effects.png': [1024, 512],
}

export const EXPECTED = Object.keys(SIZES)

export const sources = (): Record<string, unknown> | undefined => Object.values(SOURCES)[0]

export function wrongSizes(images: Images): string[] {
  return EXPECTED.filter(key => {
    const [size, image] = [SIZES[key], images[key]]
    return size && image && (image.naturalWidth !== size[0] || image.naturalHeight !== size[1])
  })
}

export const loadImages = () => decodeImages(URLS, EXPECTED)
