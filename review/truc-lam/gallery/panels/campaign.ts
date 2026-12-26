import { BOSS_STATS } from '../../../../src/data/bosses'
import { relicOf, RELICS } from '../../../../src/data/relics'
import { waveDef, type BossId } from '../../../../src/data/waves'
import { GEAR_SETS } from '../../../../src/data/gearSets'
import { evaluateGear, reachedTiers } from '../../../../src/rules/gearSets'
import { HUYEN_LOI_TREE } from '../../../../src/data/trees/huyenLoi'
import { button, el } from '../../dom'
import { ALL_MANUALS, CAMPAIGN_MANUAL_WAVES, claimManual, manualOffer, relicUse, type Journey, type Known } from '../journey'
import { replayRun } from '../replay'
import { iconCanvas, nameOf, type Gallery } from '../store'

const BOSS_WAVES = [5, 10, 15, 20]
const RUN_RELICS = RELICS.filter(relic => relic.id !== 'matNaVoDien')
const OPTIONAL = ['loiTrong', 'tranPhu', 'thienKiep', 'tuLoi', 'trongTran', 'hoThanPhu']
const BUFF_IDS = ['tuLoi', 'trongTran', 'hoThanPhu']
const SCREENS = ['Menu', 'HUD', 'Nghỉ', 'Kết quả', 'Thông tin'] as const
type Screen = (typeof SCREENS)[number]

const manualName = (id: string) => ALL_MANUALS.find(manual => manual.id === id)!

const card = (title: string, ...body: (Node | string)[]) =>
  el('article', { className: 'card' }, el('strong', {}, title), ...body)

export function renderCampaign(gallery: Gallery, host: HTMLElement) {
  let screen: Screen = 'Nghỉ'
  let wave = 2
  let run = gallery.journey.get().run

  const known = ({ learned, marked }: Journey): Known => ({
    skills: ['lienLoi', ...learned].filter(id => !BUFF_IDS.includes(id)),
    buffs: BUFF_IDS.filter(id => learned.includes(id)).length,
    variants: marked ? ['loiAn'] : [],
  })

  const check = (text: string, on: boolean, change: (on: boolean) => void) => {
    const box = el('input', { type: 'checkbox', checked: on })
    box.addEventListener('change', () => change(box.checked))
    return el('label', {}, box, ` ${text}`)
  }

  const learn = ({ learned }: Journey, id: string) => (on: boolean) =>
    gallery.journey.set({ learned: on ? [...learned, id] : learned.filter(other => other !== id) })

  const offers = (journey: Journey) => {
    if (!CAMPAIGN_MANUAL_WAVES.includes(wave)) return []
    if (journey.claimed.includes(wave)) return [el('p', {}, `Đã chốt bí kíp sau ải ${wave}.`)]
    const list = manualOffer(wave, journey.manuals, known(journey))
    if (!list.length) return [el('p', {}, 'Không có bí kíp hợp lệ, bỏ qua.')]
    const take = (id: string) => () => gallery.journey.set(claimManual(journey, wave, id))
    return [
      el('h3', {}, 'Chọn một bí kíp'),
      el('div', { className: 'cards' }, ...list.map(m => card(m.name, el('p', {}, m.effect), el('p', { className: 'cost' }, m.condition), button('Nhận', take(m.id))))),
    ]
  }

  const reward = (boss: BossId, journey: Journey) => {
    const relic = relicOf(boss)
    const owned = journey.relics.includes(relic.id)
    const grant = () =>
      gallery.journey.set({
        relics: [...journey.relics, relic.id],
        found: [...new Set([...journey.found, relic.id])],
      })
    return card(`Hạ ${BOSS_STATS[boss].name}`, iconCanvas(gallery.images, relic.id, 56), relic.name,
      el('p', {}, relicUse(relic.id)),
      button(owned ? 'Đã nhận' : 'Nhận bảo vật (mô phỏng)', grant, { disabled: owned }),
    )
  }

  const info = (journey: Journey) => {
    const counts = evaluateGear(journey.worn).counts
    const tiers = GEAR_SETS.flatMap(set => reachedTiers(counts, set).map(t => `${set.name} ${t.pieces}: ${t.text}`))
    const held = RUN_RELICS.filter(relic => journey.relics.includes(relic.id))
    const fill = () =>
      gallery.journey.set({
        manuals: ALL_MANUALS.slice(5, 10).map(m => m.id),
        relics: RUN_RELICS.map(r => r.id),
        found: [...new Set([...journey.found, ...RUN_RELICS.map(r => r.id)])],
      })
    return [
      el('h3', {}, `Bí kíp ${journey.manuals.length}/5`),
      el('div', { className: 'cards' }, ...journey.manuals.map(id => card(manualName(id).name, el('p', {}, manualName(id).effect)))),
      el('h3', {}, `Bảo vật ${held.length}/3`),
      el('div', { className: 'cards' }, ...held.map(r => card(r.name, iconCanvas(gallery.images, r.id, 32), el('p', {}, r.description)))),
      el('h3', {}, 'Thưởng bộ'),
      el('ul', {}, ...(tiers.length ? tiers : ['Chưa đạt mốc nào']).map(text => el('li', {}, text))),
      button('Điền đủ 5 bí kíp và 3 bảo vật (thử bố cục)', fill),
    ]
  }

  const hud = (journey: Journey) => {
    const { stage } = gallery.config.get()
    return [
      el('div', { className: 'bar hud' },
        el('strong', {}, stage === 'practice' ? 'Sân tập' : `Ải ${stage}/20`),
        el('span', {}, 'Máu 120/150'),
        el('span', {}, `Vàng ${journey.coins}`),
        el('span', {}, 'Cấp 9'),
      ),
      el('div', { className: 'bar' }, ...Object.values(HUYEN_LOI_TREE.nodes).map(id => iconCanvas(gallery.images, id, 40))),
      el('p', {}, `Bảo vật: ${journey.relics.map(nameOf).join(', ') || 'chưa có'}. Phím buff: Q và E.`),
    ]
  }

  const rest = (journey: Journey) => {
    if (wave === 20) return [el('p', {}, 'Ải 20 không có trang nghỉ, tiệm hay bí kíp; xem tab Kết quả.')]
    const boss = waveDef(wave).boss
    return [
      el('h3', {}, `Nghỉ sau ải ${wave}/20 · tiếp theo ải ${wave + 1}`),
      ...(boss ? [reward(boss, journey)] : []),
      ...offers(journey),
      el('p', {}, 'Tiệm: bốn món, xem ở mục “Tiệm, trang bị và lịch sử”.'),
    ]
  }

  const result = (journey: Journey) => [
    el('h3', {}, 'Chiến thắng · 20/20 ải'),
    el('p', {}, 'Vô Diện Tông Sư đã gục. Không mở tiệm, không mời bí kíp.'),
    reward('voDienTongSu', journey),
    el('p', {}, 'Mặt Nạ Vô Diện vào bộ sưu tập. Chơi lại bắt đầu từ ải 1 tay trắng.'),
    button('Chơi lại (mô phỏng)', () => replayRun(gallery)),
  ]

  const body = (journey: Journey): (Node | string)[] => {
    if (screen === 'Menu') {
      return [el('h3', {}, 'Võ Nhân · Trương Cổ · Chính Tông'), el('p', {}, 'Hành trình 20 ải: Trúc Lâm, Cổ Trấn, Tuyết Sơn.'), button('Bắt đầu', () => { screen = 'HUD'; draw() }), button('Sân tập', () => { gallery.config.set({ stage: 'practice' }); screen = 'HUD'; draw() })]
    }
    if (screen === 'HUD') return hud(journey)
    if (screen === 'Nghỉ') return rest(journey)
    if (screen === 'Kết quả') return result(journey)
    return info(journey)
  }

  const draw = () => {
    const journey = gallery.journey.get()
    if (journey.run !== run) {
      run = journey.run
      wave = 2
    }
    const waves = [...new Set([...CAMPAIGN_MANUAL_WAVES, ...BOSS_WAVES])].sort((a, b) => a - b)
    host.replaceChildren(
      el('div', { className: 'bar' }, ...SCREENS.map(name => button(name, () => { screen = name; draw() }, { ariaPressed: String(name === screen) }))),
      el('div', { className: 'bar' },
        'Đã học ngoài Thiên Tế Tấn Lôi:',
        ...OPTIONAL.map(id => check(nameOf(id), journey.learned.includes(id), learn(journey, id))),
        check('Túy Tiên Tá Cốt', journey.marked, marked => gallery.journey.set({ marked })),
      ),
      el('div', { className: 'bar' }, 'Mốc nghỉ:', ...waves.map(n => button(`Sau ải ${n}`, () => { wave = n; screen = 'Nghỉ'; draw() }, { ariaPressed: String(n === wave) }))),
      el('div', { className: 'screen' }, ...body(journey)),
    )
  }
  gallery.journey.watch(draw)
  gallery.config.watch(draw)
}
