import {
  chainBolt, impactBeat, motif, skyBoltOnto, startBeat,
  type Motif, type SpellSprite,
} from '../art/effects/illustrated'
import { flashAlpha, type EffectPainter } from '../art/effects/painter'
import { TALISMAN_FALL } from '../art/effects/talisman'
import { HIP_ABOVE_CENTER } from '../art/figures/hero'
import type { Figure } from '../art/figures/types'
import type { Point } from '../sim/arena'
import { STEP, type SimEvent, type Target } from '../sim/world'
import { chestOf } from './anchors'

type Cast = Extract<SimEvent, { type: 'cast' }>
type Buff = Extract<SimEvent, { type: 'buff' }>

interface Playing extends SpellSprite {
  layer: 'ground' | 'air'
  age: number
  life: number
  drop: number
  extra: boolean
  follow: Point | null
}

type Timing = Partial<Pick<Playing, 'layer' | 'age' | 'drop' | 'extra' | 'follow'>>

export interface SpellArt {
  add(event: SimEvent, hero: Point, tip: Point, delay?: number): void
  tick(hero: Point): void
  draw(ground: EffectPainter, air: EffectPainter, reduceFlash: boolean, lean: boolean): void
}

const MAX_SPELLS = 48
const HOP_DELAY = 0.03
const FADE_SHARE = 0.4
const BUFF_LIFE = 0.6
const BUFF_MOTIFS: Partial<Record<Buff['id'], Motif>> = { tuLoi: 'charge', trongTran: 'drum', hoThanPhu: 'shield' }
const AT_HIP: Point = { x: 0, y: -HIP_ABOVE_CENTER }

export function createSpellArt(heroFigure: Figure): SpellArt {
  const playing: Playing[] = []

  const play = (sprite: SpellSprite, life: number, { layer = 'air', age = 0, drop = 0, extra = false, follow = null }: Timing = {}) => {
    if (playing.length >= MAX_SPELLS) playing.shift()
    playing.push({ ...sprite, layer, life, age, drop, extra, follow })
  }

  const bodyOf = (target: Target): Point => (target.kind ? chestOf(target, heroFigure) : target)

  const chain = (event: Cast, hero: Point, tip: Point, delay: number) => {
    const fromHero = event.x === hero.x && event.y === hero.y
    let from = fromHero ? tip : chestOf(event, heroFigure)
    if (fromHero) play(startBeat('lienLoi', tip), 0.16, { age: -delay })
    event.points.forEach((point, hop) => {
      const to = chestOf(point, heroFigure)
      const age = -delay - hop * HOP_DELAY
      play(chainBolt(from, to), 0.2, { age })
      if (point.kind) play(impactBeat('lienLoi', to), 0.22, { age, extra: true })
      from = to
    })
  }

  const strike = (to: Point, delay: number) => {
    play(skyBoltOnto(to), 0.25, { age: -delay })
    play(impactBeat('thienKiep', to), 0.3, { age: -delay, extra: true })
  }

  const storm = (event: Cast, hero: Point, tip: Point, delay: number) => {
    if (event.x === hero.x && event.y === hero.y) play(startBeat('thienKiep', tip), 0.16, { age: -delay })
    for (const point of event.points) strike(bodyOf(point), delay)
  }

  const cast = (event: Cast, hero: Point, tip: Point, delay: number) => {
    switch (event.skillId) {
      case 'lienLoi':
        chain(event, hero, tip, delay)
        break
      case 'thienKiep':
        storm(event, hero, tip, delay)
        break
      case 'loiTrong':
        play(motif('wave', event, event.radius * 2.2), 0.35, { layer: 'ground', age: -delay })
        if (event.variant === 'hoThe') play(motif('shield', hero, 70), BUFF_LIFE, { age: -delay, follow: AT_HIP })
        break
      case 'tranPhu':
        for (const { x, y } of event.points) play(motif('talisman', { x, y: y - 12 }, 34), 0.3, { age: -delay, drop: 40 })
        break
    }
  }

  return {
    add(event, hero, tip, delay = 0) {
      if (event.type === 'cast') cast(event, hero, tip, delay)
      else if (event.type === 'skyBolt') strike(bodyOf(event), TALISMAN_FALL)
      else if (event.type === 'buff') {
        const name = BUFF_MOTIFS[event.id]
        if (name) play(motif(name, hero, 44), BUFF_LIFE, { follow: AT_HIP })
      }
    },
    tick(hero) {
      let kept = 0
      for (const spell of playing) {
        spell.age += STEP
        if (spell.follow) spell.at = { x: hero.x + spell.follow.x, y: hero.y + spell.follow.y }
        if (spell.age < spell.life) playing[kept++] = spell
      }
      playing.length = kept
    },
    draw(ground, air, reduceFlash, lean) {
      for (const { layer, key, frame, at, width, height, angle, age, life, drop, extra } of playing) {
        if (age < 0 || (lean && extra)) continue
        const progress = age / life
        const fading = Math.min(1, (1 - progress) / FADE_SHARE)
        const painter = layer === 'ground' ? ground : air
        const y = at.y - drop * Math.max(0, 1 - progress * 3)
        painter.sprite(key, frame, at.x, y, { width, height, angle, alpha: flashAlpha(fading, reduceFlash) })
      }
    },
  }
}
