import { motifBook, type Motif } from '../art/effects/flipbook'
import { HIP_ABOVE_CENTER } from '../art/figures/hero'
import type { Figure } from '../art/figures/types'
import type { Point } from '../sim/arena'
import { STEP, type SimEvent } from '../sim/world'
import { paintClip, type Clip, type SpellLayers } from './clips'
import { castClips, explosionClips, skyBoltClips, type Caster } from './conLonSpells'

type Buff = Extract<SimEvent, { type: 'buff' }>

interface Playing {
  clip: Clip
  age: number
}

export interface SpellArt {
  add(event: SimEvent, hero: Point, tip: Point, delay?: number): void
  tick(): void
  draw(layers: SpellLayers, hero: Point, reduceFlash: boolean, lean: boolean): void
}

export const MAX_SPELLS = 140
const BUFF_LIFE = 0.6
const BUFF_SIZE = 44
const BUFF_MOTIFS: Partial<Record<Buff['id'], Motif>> = { tuLoi: 'charge', trongTran: 'drum', hoThanPhu: 'shield' }

function buffClips({ id }: Buff): Clip[] {
  const motif = BUFF_MOTIFS[id]
  if (!motif) return []
  const at = { x: 0, y: -HIP_ABOVE_CENTER }
  return [{ book: motifBook(motif), at, width: BUFF_SIZE, height: BUFF_SIZE, life: BUFF_LIFE, follow: true, from: 0.6, glow: 0 }]
}

function clipsOf(event: SimEvent, caster: Caster): Clip[] {
  switch (event.type) {
    case 'cast':
      return castClips(event, caster)
    case 'explosion':
      return explosionClips(event)
    case 'skyBolt':
      return skyBoltClips(event, caster.figure)
    case 'buff':
      return buffClips(event)
    default:
      return []
  }
}

export function createSpellArt(figure: Figure): SpellArt {
  let playing: Playing[] = []

  return {
    add(event, hero, tip, delay = 0) {
      for (const clip of clipsOf(event, { hero, tip, figure })) playing.push({ clip, age: -delay - (clip.delay ?? 0) })
      const excess = playing.length - MAX_SPELLS
      if (excess <= 0) return
      const spare = new Set(playing.filter(({ clip }) => clip.extra).slice(0, excess))
      playing = playing.filter((spell) => !spare.has(spell)).slice(-MAX_SPELLS)
    },
    tick() {
      playing = playing.filter((spell) => (spell.age += STEP) < spell.clip.life)
    },
    draw(layers, hero, reduceFlash, lean) {
      for (const { clip, age } of playing) {
        if (lean && clip.extra) continue
        const at = clip.follow ? { x: hero.x + clip.at.x, y: hero.y + clip.at.y } : clip.at
        paintClip(layers, clip.follow ? { ...clip, at } : clip, age, reduceFlash)
      }
    },
  }
}
