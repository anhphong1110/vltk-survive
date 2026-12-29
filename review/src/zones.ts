import { sceneOfWave } from '../../src/art/artGroups.ts'
import { drawGround } from '../../src/battle/draw/ground.ts'
import { StageCamera } from '../../src/battle/geometry/stageCamera.ts'
import { createPhaserHost } from '../../src/battle/phaser/host.ts'
import { DEPTH_SCALE } from '../../src/shell/groundProjection.ts'
import { ZONE_ITEMS, type ZoneItem } from './catalog.ts'
import { choices, el } from './dom.ts'
import type { Feedback } from './feedback.ts'
import { lostNotice, zoneOwners } from './lostArt.ts'
import { markControl } from './marks.ts'
import { drawWhileSeen, NO_SHAKE, settled, type Tick } from './stage.ts'

function dragToLookAround(canvas: HTMLCanvasElement, camera: StageCamera): void {
  let from: PointerEvent | null = null
  canvas.addEventListener('pointerdown', (event) => {
    from = event
    canvas.setPointerCapture(event.pointerId)
  })
  canvas.addEventListener('pointermove', (event) => {
    if (!from) return
    camera.follow(
      camera.centerX - (event.clientX - from.clientX) / camera.zoom,
      camera.centerZ - (event.clientY - from.clientY) / (camera.zoom * DEPTH_SCALE),
    )
    from = event
  })
  const release = () => {
    from = null
  }
  canvas.addEventListener('pointerup', release)
  canvas.addEventListener('pointercancel', release)
}

export function mountZones(section: HTMLElement, feedback: Feedback): void {
  const frame = section.querySelector<HTMLElement>('.frame')!
  const caption = el('p', { className: 'now' })
  const camera = new StageCamera()
  let zone: ZoneItem = ZONE_ITEMS[0]!

  const show = (chosen: ZoneItem) => {
    zone = chosen
    camera.follow(0, 0)
    caption.textContent = `Đang xem: ${zone.name}. Kéo trên hình để xem chỗ khác.`
  }
  const picker = choices(ZONE_ITEMS.map((item) => [item, 'Xem'] as const), zone, show)
  show(zone)

  frame.classList.add('tall', 'draggable')
  frame.append(caption)
  section.querySelector('.list')!.append(...ZONE_ITEMS.map((item) =>
    el('div', { className: 'row' },
      el('strong', { textContent: item.name }), picker.buttons.get(item)!, markControl(feedback, item))))

  drawWhileSeen(section, frame, (canvas): Tick => {
    const host = createPhaserHost(canvas, camera, { drawsWithoutLostArt: true })
    const groups = ZONE_ITEMS.map(({ wave }) => `zone:${sceneOfWave(wave)}` as const)
    host.art.want(['common', ...groups])
    dragToLookAround(canvas, camera)
    return (nowMs) => {
      const { layers } = host
      if (layers) {
        const art = { has: () => settled(host.art, `zone:${sceneOfWave(zone.wave)}`) }
        drawGround(layers, zone, nowMs / 1000, false, camera.stageView, art)
        host.step(nowMs, NO_SHAKE)
      }
      return {
        ready: layers !== null && groups.every((group) => settled(host.art, group)),
        notice: lostNotice(host.art.lostFiles, zoneOwners),
      }
    }
  })
}
