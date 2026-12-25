import { variantById, variantsOf } from '../../../src/data/variants'
import { button } from '../dom'
import { RANKS, type EffectId } from '../effects'
import type { Stage } from '../stage'
import { HUYEN_LOI_TREE } from '../../../src/data/trees/huyenLoi'
import { nameOf, type Config, type Gallery } from './store'

const STAGES: readonly Stage[] = [...Array.from({ length: 20 }, (_, i) => i + 1), 'practice']
export const SKILL_IDS = Object.values(HUYEN_LOI_TREE.nodes) as EffectId[]

function picker<T>(
  id: string,
  options: readonly T[],
  text: (value: T) => string,
  current: T,
  choose: (value: T) => void,
) {
  document.getElementById(id)!.replaceChildren(
    ...options.map(value => button(text(value), () => choose(value), { ariaPressed: String(value === current) })),
  )
}

export function pickSkill(gallery: Gallery, skill: EffectId) {
  const { variant } = gallery.config.get()
  gallery.config.set({ skill, variant: variant && variantById(variant).skillId === skill ? variant : undefined })
}

function stageText(stage: Stage) {
  return stage === 'practice' ? 'Sân tập' : String(stage)
}

function render(gallery: Gallery, config: Config) {
  const { set } = gallery.config
  picker('stage', STAGES, stageText, config.stage, stage => set({ stage }))
  picker('skill', SKILL_IDS, nameOf, config.skill, skill => pickSkill(gallery, skill))
  picker('rank', RANKS, String, config.rank, rank => set({ rank, variant: rank < 4 ? undefined : config.variant }))
  const variants = [undefined, ...variantsOf(config.skill).map(v => v.id)]
  picker('variant', variants, id => (id ? variantById(id).name : 'Gốc'), config.variant, variant =>
    set({ variant, rank: variant && config.rank < 4 ? 4 : config.rank }),
  )
  picker('count', [12, 60, 300], String, config.count, count => set({ count }))
}

function toggle(gallery: Gallery, id: 'reduceFlash' | 'relics') {
  const box = document.getElementById(id) as HTMLInputElement
  gallery.config.watch(config => {
    box.checked = config[id]
  })
  box.addEventListener('change', () => gallery.config.set({ [id]: box.checked }))
}

export function bindScene(gallery: Gallery) {
  gallery.config.watch(config => render(gallery, config))
  toggle(gallery, 'reduceFlash')
  toggle(gallery, 'relics')
}
