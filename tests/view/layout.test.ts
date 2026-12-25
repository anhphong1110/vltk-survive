import type { Scene } from 'phaser'
import { beforeAll, describe, expect, test, vi } from 'vitest'
import { characterById } from '../../src/data/characters'
import { GEAR, gearById } from '../../src/data/gear'
import { GEAR_SETS } from '../../src/data/gearSets'
import { MANUALS } from '../../src/data/manuals'
import { GEAR_SLOTS } from '../../src/data/types'
import { characterCards, cardDetail } from '../../src/view/selectView'
import { TEXT } from '../../src/view/theme'
import { RELICS } from '../../src/data/relics'
import { SLOT_IDS, SLOT_KIND, type SlotId } from '../../src/data/trees/types'
import { treeOf } from '../../src/data/trees'
import { variantsOf } from '../../src/data/variants'
import { createProgress, type Progress } from '../../src/rules/milestones'
import type { Notice } from '../../src/save/session'
import { createBattle, startRun, startTraining, type Run } from '../../src/sim/run'
import { createHud } from '../../src/view/hud'
import { inShop, offer } from '../sim/runs'
import { loadFontMetrics, type Font } from './fontMetrics'
import { layoutScene, type Bounds } from './layoutScene'

vi.mock('phaser', () => ({ Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown' } }, BlendModes: {} }))
vi.mock('../../src/audio/engine', () => ({ audio: { playTrack: () => {}, play: () => {} } }))

const fonts: Record<string, Font> = {}
const SLACK = 0.5

const relics = RELICS.map((relic) => relic.id)
const dress = (ids: readonly string[]) => Object.fromEntries(ids.map((id) => [gearById(id).slot, id]))
const MIXED = [...GEAR_SETS[0].pieceIds.slice(0, 3), ...GEAR_SETS[1].pieceIds.slice(3)]
const veteran: Progress = {
  ...createProgress(),
  relics,
  kills: 99999,
  bestWave: { chinhTong: 19, dungHop: 19, loanVo: 19 },
}

interface Opened {
  scene: object
  data?: object
  progress?: Progress
  notices?: Notice[]
}

function open({ scene: instance, data, progress = veteran, notices = [] }: Opened) {
  const layout = layoutScene({ progress, takeNotices: () => notices })
  const scene = Object.assign(instance, layout.parts) as { init?(data?: object): void; create?(): void; update?(t: number, d: number): void }
  scene.init?.(data)
  scene.create?.()
  scene.update?.(0, 16)
  return layout
}

function overlap(a: Bounds, b: Bounds): boolean {
  return a.left < b.right - SLACK && b.left < a.right - SLACK && a.top < b.bottom - SLACK && b.top < a.bottom - SLACK
}

function contains(box: Bounds, { left, top, right, bottom }: Bounds): boolean {
  return left >= box.left - SLACK && top >= box.top - SLACK && right <= box.right + SLACK && bottom <= box.bottom + SLACK
}

function problems(layout: ReturnType<typeof layoutScene>): string[] {
  const { texts, boxes, icons } = layout.bounds(fonts)
  const screen = { label: 'screen', left: 0, top: 0, right: 640, bottom: 360 }
  return texts.flatMap((text, index) => {
    const around = boxes.filter((box) => text.x >= box.left && text.x <= box.right && text.y >= box.top && text.y <= box.bottom)
    const area = (box: Bounds) => (box.right - box.left) * (box.bottom - box.top)
    const home = around.sort((a, b) => area(a) - area(b))[0] ?? screen
    const spills = contains(home, text) && contains(screen, text) ? [] : [`tràn: ${JSON.stringify(text)} trong ${JSON.stringify(home)}`]
    const clashes = [...texts.slice(index + 1), ...icons].filter((other) => overlap(text, other))
    return [...spills, ...clashes.map((other) => `đè: ${JSON.stringify(text)} lên ${JSON.stringify(other)}`)]
  })
}

beforeAll(async () => {
  vi.stubGlobal('window', { addEventListener: () => {} })
  fonts['500'] = await loadFontMetrics(500)
  fonts['700'] = await loadFontMetrics(700)
})

async function sceneOf(name: string): Promise<object> {
  const module = await import(`../../src/scenes/${name}.ts`)
  return new module[name]()
}

describe('chữ nằm gọn trong khung với phông Be Vietnam Pro', () => {
  test.each(['Menu', 'Settings', 'Milestones'])('trang %s', async (name) => {
    expect(problems(open({ scene: await sceneOf(name) }))).toEqual([])
    expect(problems(open({ scene: await sceneOf(name), progress: createProgress() }))).toEqual([])
  })

  test.each(['gear', 'relics'])('bộ sưu tập, thẻ %s', async (tab) => {
    const collected = { foundGear: GEAR.map((gear) => gear.id), firstFullSet: { thienLoi: 'macThanhDang', huyenVu: 'lucTranNhac' } } as const
    for (const progress of [{ ...veteran, ...collected, foundGear: [...collected.foundGear] }, createProgress()]) {
      const scene = await sceneOf('Collection')
      const layout = open({ scene, progress })
      ;(scene as { show(tab: string): void }).show(tab)
      expect(problems(layout)).toEqual([])
    }
  })

  test.each(['chinhTong', 'dungHop', 'loanVo'])('chọn nhân vật, chế độ %s', async (mode) => {
    expect(problems(open({ scene: await sceneOf('Select'), data: { mode } }))).toEqual([])
  })

  test.each(['won', 'lost', 'stageEnd'])('kết quả %s', async (phase) => {
    const run = { ...startRun('truongCo', 'chinhTong', 1), phase, wave: 19, gold: 99999 }
    expect(problems(open({ scene: await sceneOf('Result'), data: { run } }))).toEqual([])
  })

  test.each(SLOT_IDS)('Võ Công, ô %s ở mọi cấp', async (slot: SlotId) => {
    const max = { skill: 10, buff: 5, perk: 5, ultimate: 10 }[SLOT_KIND[slot]]
    const mastered = Object.fromEntries(SLOT_IDS.map((id) => [id, SLOT_KIND[id] === 'skill' ? 10 : 5]))
    for (let level = 0; level <= max; level++) {
      const runs: Run[] = [
        { ...inShop(), exp: 999999, gold: 99999, learned: { ...mastered, [slot]: level } },
        { ...inShop(), learned: level === 0 ? {} : { [slot]: level } },
      ]
      for (const run of runs) {
        for (const from of [undefined, 'Battle']) {
          expect(problems(selecting(await sceneOf('Arts'), slot, { run, from }))).toEqual([])
        }
      }
    }
  })

  test.each(['root', 'skillA', 'skillB', 'ultimate'] as const)('Võ Công, chọn hướng ô %s', async (slot) => {
    const mastered = Object.fromEntries(SLOT_IDS.map((id) => [id, SLOT_KIND[id] === 'skill' ? 10 : 5]))
    const skillId = treeOf('huyenLoi').nodes[slot]
    for (const variant of [undefined, ...variantsOf(skillId)]) {
      for (const training of [false, true]) {
        for (const level of variant ? [4, 7, 10] : [3]) {
          const learned = { ...mastered, [slot]: level }
          const run = { ...inShop(), exp: 999999, gold: 99999, training, learned, variants: variant ? { [slot]: variant.id } : {} }
          const scene = await sceneOf('Arts')
          const layout = selecting(scene, slot, { run, from: 'Battle' })
          expect(problems(layout)).toEqual([])
          ;(scene as { openPicker(): void }).openPicker()
          expect(problems(layout)).toEqual([])
        }
      }
    }
  })

  test('mọi món trong cửa hàng', async () => {
    for (let start = 0; start < GEAR.length; start += 4) {
      const offers = GEAR.slice(start, start + 4).map((gear) => offer({ gearId: gear.id }))
      const worn = Object.fromEntries(GEAR.slice(start, start + 4).map((gear) => [gear.slot, gear.id]))
      for (const gold of [0, 99999]) {
        const run = inShop({ gold, worn, wave: 4 }, offers)
        expect(problems(open({ scene: await sceneOf('Shop'), data: { run } }))).toEqual([])
      }
    }
  })

  test('mỗi ô đang mặc món có mô tả dài nhất', async () => {
    const worn = Object.fromEntries(
      [...GEAR].sort((a, b) => Object.keys(a.modifiers).length - Object.keys(b.modifiers).length).map((gear) => [gear.slot, gear.id]),
    )
    expect(problems(open({ scene: await sceneOf('Shop'), data: { run: inShop({ worn }) } }))).toEqual([])
  })

  test.each(GEAR_SLOTS)('so sánh và đang mặc, mọi cặp %s', async (slot) => {
    const pieces = GEAR.filter((gear) => gear.slot === slot)
    for (const worn of pieces) {
      for (let start = 0; start < pieces.length; start += 4) {
        const offers = pieces.slice(start, start + 4).map((gear) => offer({ gearId: gear.id, locked: true }))
        const run = inShop({ gold: 0, worn: { [slot]: worn.id }, wave: 4 }, offers)
        expect(problems(open({ scene: await sceneOf('Shop'), data: { run } }))).toEqual([])
      }
    }
  })

  test('mọi món xem trước trên bộ đồ đang mặc', async () => {
    for (const set of GEAR_SETS) {
      const worn = Object.fromEntries(set.pieceIds.map((id) => [gearById(id).slot, id]))
      for (const gear of GEAR) {
        const run = inShop({ worn, gold: 99999 }, [offer({ gearId: gear.id })])
        expect(problems(open({ scene: await sceneOf('GearPreview'), data: { run, index: 0, from: 'Shop' } }))).toEqual([])
      }
    }
  })

  test('cửa hàng với bộ đồ trọn và phối 3+2', async () => {
    for (const worn of [...GEAR_SETS.map((set) => set.pieceIds), MIXED]) {
      const run = inShop({ worn: dress(worn), gold: 99999 }, GEAR_SETS[1].pieceIds.slice(0, 4).map((gearId) => offer({ gearId })))
      expect(problems(open({ scene: await sceneOf('Shop'), data: { run } }))).toEqual([])
      expect(problems(open({ scene: await sceneOf('ShopInfo'), data: { run: { ...run, relics, learned: { root: 10 } }, from: 'Shop' } }))).toEqual([])
    }
  })

  test('mặc thử ở sân tập', async () => {
    for (const worn of [[], ...GEAR_SETS.map((set) => set.pieceIds), MIXED]) {
      const run = { ...startTraining('truongCo', 1), worn: dress(worn) }
      expect(problems(open({ scene: await sceneOf('TrainingGear'), data: { run, from: 'Battle' } }))).toEqual([])
    }
  })

  test('thẻ nhân vật khóa vừa một dòng với mọi điều kiện mở', () => {
    for (const card of characterCards('chinhTong', [])) {
      expect(fonts['500'].width(cardDetail(card), TEXT.body)).toBeLessThanOrEqual(170)
    }
  })

  test('thông tin lượt chơi', async () => {
    const run = inShop({ relics, learned: { root: 10, skillA: 10, skillB: 10, ultimate: 10 } })
    expect(problems(open({ scene: await sceneOf('ShopInfo'), data: { run, from: 'Shop' } }))).toEqual([])
  })

  test.each(MANUALS.map(({ id }, start) => [id, start] as const))('thông tin lượt chơi có năm bí kíp từ %s', async (_, start) => {
    const manuals = Array.from({ length: 5 }, (_, step) => MANUALS[(start + step) % MANUALS.length].id)
    for (const held of [relics.slice(0, 3), relics]) {
      const worn = dress(MIXED)
      const run = inShop({ relics: held, manuals, worn, learned: { root: 10, skillA: 10, skillB: 10, ultimate: 10 } })
      const before = structuredClone(run)
      const scene = await sceneOf('ShopInfo')
      const layout = open({ scene, data: { run, from: 'Shop' } })
      for (const page of ['build', 'stats']) {
        ;(scene as { show(page: string): void }).show(page)
        expect(problems(layout)).toEqual([])
      }
      expect(run).toEqual(before)
    }
  })

  test.each([1, 2, 3])('chọn bí kíp, %i lựa chọn', async (count) => {
    for (let start = 0; start < MANUALS.length; start++) {
      const manualOffer = Array.from({ length: count }, (_, step) => MANUALS[(start + step) % MANUALS.length].id)
      const run = inShop({ wave: 4, gold: 99999, manualOffer })
      expect(problems(open({ scene: await sceneOf('Manuals'), data: { run } }))).toEqual([])
    }
  })

  test.each([{ from: 'Battle' }, { from: 'Shop' }, { from: 'Battle', training: startTraining('truongCo', 1) }])(
    'menu tạm dừng %#',
    async (data) => {
      for (const shown of ['root', 'settings', 'confirm']) {
        const scene = await sceneOf('RunMenu')
        const layout = layoutScene({ progress: veteran })
        const menu = Object.assign(scene, layout.parts) as unknown as { init(d: object): void; create(): void; shown: string }
        menu.init(data)
        menu.create()
        ;(scene as { shown: string }).shown = shown
        ;(scene as unknown as { render(): void }).render()
        expect(problems(layout)).toEqual([])
      }
    },
  )

  test('thông báo', async () => {
    const notices: Notice[] = [{ type: 'corrupt' }, { type: 'unavailable' }, { type: 'unsaved' }, { type: 'unlocked', characterId: 'lucTranNhac' }]
    expect(problems(open({ scene: await sceneOf('Notices'), notices }))).toEqual([])
  })

  test.each([1, 5, 10, 15, 19])('màn hình trong trận, màn %i', (wave) => {
    for (const [status, training] of [['fighting', false], ['fighting', true], ['cleared', false], ['dead', false]] as const) {
      const layout = layoutScene()
      const hud = createHud(layout.parts as unknown as Scene, 0, { gold: 99999, exp: 99999 })
      const learned = { root: 10, sharedBuff: 5, skillA: 10, buffA: 5, skillB: 10, ultimate: 10 }
      const run = { ...startRun(characterById('truongCo').id, 'chinhTong', 1), wave, training, learned, bindings: ['tuLoi', 'trongTran'] as Run['bindings'] }
      const world = createBattle(run)
      world.status = status
      world.hero.hp = world.hero.maxHp = 9999
      const message = { fighting: null, cleared: `Qua màn ${wave}!\nĐã mang Hổ Phù Hắc Lâm · nhận 100 vàng\nNhấn Enter hoặc bấm chuột để vào trang Võ Công`, dead: 'Bạn đã gục ngã\nNhấn Enter hoặc bấm chuột để xem kết quả' }[status]
      hud.draw(world, message)
      expect(problems(layout)).toEqual([])
      for (const slot of world.buffs) Object.assign(slot!, { remaining: 6, cooldown: 15 })
      hud.draw(world, message)
      expect(problems(layout)).toEqual([])
      for (const slot of world.buffs) slot!.remaining = 0
      hud.draw(world, message)
      expect(problems(layout)).toEqual([])
    }
  })
})

function selecting(instance: object, slot: SlotId, data: { run: Run; from?: string }) {
  const layout = layoutScene({ progress: veteran })
  const scene = Object.assign(instance, layout.parts) as unknown as { init(d: object): void; create(): void; select(slot: SlotId): void }
  scene.init(data)
  scene.create()
  scene.select(slot)
  return layout
}
