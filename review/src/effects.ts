import { createPhaserBattleRenderer } from '../../src/battle/phaserBattleRenderer.ts'
import { skillName } from '../../src/view-models/shared/labels.ts'
import { EFFECT_ITEMS, EFFECT_ROWS, type EffectItem, type EffectRow } from './catalog.ts'
import { choices, el } from './dom.ts'
import { createEffectScene, type EffectScene } from './effectScene.ts'
import type { Feedback } from './feedback.ts'
import { effectOwners, lostNotice } from './lostArt.ts'
import { markControl } from './marks.ts'
import { drawWhileSeen, NO_SHAKE, settled, type Tick } from './stage.ts'

const PREVIEW_QUALITY = 'medium'

function captionFor({ name }: EffectItem, { build, triggers }: EffectScene): string {
  const [first] = build.activeSkills
  const starter = build.buffSkills.length && first ? ` (kèm chiêu ${skillName(first.skillId)})` : ''
  return `Đang xem: ${name}${starter} · Đã tung: ${triggers} lần`
}

function rowsByGroup(): Map<string, EffectRow[]> {
  const groups = new Map<string, EffectRow[]>()
  for (const row of EFFECT_ROWS) groups.set(row.group, [...(groups.get(row.group) ?? []), row])
  return groups
}

export function mountEffects(section: HTMLElement, feedback: Feedback): void {
  const frame = section.querySelector<HTMLElement>('.frame')!
  const caption = el('p', { className: 'now' })
  let item: EffectItem = EFFECT_ITEMS[0]!
  let scene: EffectScene | null = null
  let prepare: ((next: EffectScene) => void) | null = null

  const play = (chosen: EffectItem) => {
    item = chosen
    scene = createEffectScene(chosen.play)
    caption.textContent = captionFor(item, scene)
    prepare?.(scene)
  }
  const picker = choices(EFFECT_ITEMS.map((each) => [each, each.button] as const), item, play)
  play(item)

  frame.classList.add('tall')
  frame.append(caption)
  section.querySelector('.list')!.append(...[...rowsByGroup()].flatMap(([group, rows]) => [
    el('h3', { textContent: group }),
    ...rows.map((row) => el('div', { className: 'family' },
      el('strong', { textContent: row.title }),
      ...row.items.map((each) =>
        el('div', { className: 'row' }, picker.buttons.get(each)!, markControl(feedback, each))))),
  ]))

  drawWhileSeen(section, frame, (canvas): Tick => {
    const renderer = createPhaserBattleRenderer(canvas, { drawsWithoutLostArt: true })
    const { host } = renderer
    renderer.applyMotionSettings({
      graphicsQuality: PREVIEW_QUALITY,
      reducedMotion: false,
      reduceFlash: false,
      screenShake: true,
    })
    prepare = ({ sect }) => renderer.prepareWave(1, sect)
    prepare(scene!)
    return (nowMs, dtSeconds) => {
      const playing = scene!
      const sect = `sect:${playing.sect}` as const
      const loaded = settled(host.art, sect)
      if (host.layers && loaded) {
        playing.advance(dtSeconds, (event) =>
          renderer.showEvent(event, playing.sim.snapshot, playing.build, nowMs, PREVIEW_QUALITY))
        renderer.render(playing.sim.renderSnapshot, nowMs)
        const text = captionFor(item, playing)
        if (caption.textContent !== text) caption.textContent = text
      } else if (host.layers) host.step(nowMs, NO_SHAKE)
      return {
        ready: host.layers !== null && loaded && settled(host.art, 'zone:trucLam'),
        notice: lostNotice(host.art.lostFiles, effectOwners),
      }
    }
  })
}
