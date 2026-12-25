import type { Images } from './stage'

const URLS = import.meta.glob<string>('./assets/{hero,stage,pilot}/*.{png,webp}', {
  eager: true,
  query: '?inline',
  import: 'default',
})

const SOURCES = import.meta.glob<unknown>('./assets/sources.json', { eager: true, import: 'default' })

const EXPECTED = [
  'hero/upper.png',
  'hero/lower.png',
  'hero/staff.png',
  'stage/day.webp',
  'stage/night.webp',
  'stage/foes.png',
  'stage/accents.png',
  'pilot/baseline.png',
  'pilot/nostalgia.png',
  'pilot/casts.png',
]

export const sources = (): unknown => Object.values(SOURCES)[0]

export async function loadImages(): Promise<{ images: Images; missing: string[] }> {
  const images: Images = {}
  const missing: string[] = []
  await Promise.all(
    EXPECTED.map(async key => {
      const url = URLS[`./assets/${key}`]
      const image = new Image()
      try {
        if (!url) throw new Error(key)
        image.src = url
        await image.decode()
        images[key] = image
      } catch {
        missing.push(key)
      }
    }),
  )
  return { images, missing: missing.sort() }
}
