import type { SectId } from '../contracts/skills.ts'

export const HERO_FILES: Readonly<Record<SectId, { frames: string; sheets: readonly string[]; portrait: string }>> = {
  huyenLoi: {
    frames: 'hero/frames.json',
    sheets: ['hero/upper.png', 'hero/lower.png', 'hero/staff.png'],
    portrait: 'heroes/truongCo/portrait.webp',
  },
  lietHoa: {
    frames: 'heroes/toYen/frames.json',
    sheets: [0, 1, 2, 3, 4, 5, 6, 7].map((aim) => `heroes/toYen/aim-${aim}.webp`),
    portrait: 'heroes/toYen/portrait.webp',
  },
}

export const portraitUrl = (sect: SectId): string => `${import.meta.env.BASE_URL}assets/art/${HERO_FILES[sect].portrait}`
