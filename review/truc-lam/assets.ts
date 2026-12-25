import { decodeImages } from './dom'

const URLS = import.meta.glob<string>(
  ['./assets/hero/*.{png,webp}', './assets/stage/{day,night}.webp', './assets/stage/{foes,accents}.png', './assets/pilot/*.png'],
  { eager: true, query: '?inline', import: 'default' },
)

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

export const loadImages = () => decodeImages(URLS, EXPECTED)
