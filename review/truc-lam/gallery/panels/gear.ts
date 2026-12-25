import { GEAR, gearById, gearPrice } from '../../../../src/data/gear'
import { GEAR_SETS } from '../../../../src/data/gearSets'
import { RELICS } from '../../../../src/data/relics'
import { GEAR_SLOTS, type GearSlot } from '../../../../src/data/types'
import { refundFor, type Worn } from '../../../../src/rules/gear'
import { evaluateGear } from '../../../../src/rules/gearSets'
import { button, el } from '../../dom'
import { previewSwap, relicUse, restock, setStatus, wear, type Journey, type SetStatus } from '../journey'
import { replayRun } from '../replay'
import { iconCanvas, nameOf, type Gallery } from '../store'

const SLOT_NAMES: Record<GearSlot, string> = {
  weapon: 'Trượng',
  robe: 'Áo',
  hat: 'Nón',
  boots: 'Giày',
  charm: 'Bùa',
}
const STATUS: Record<SetStatus, string> = {
  missing: 'Còn thiếu món',
  collected: 'Đã tìm đủ, chưa mặc đủ',
  activated: 'Từng mặc đủ 5/5',
}
const [THIEN_LOI, HUYEN_VU] = GEAR_SETS.map(set => set.pieceIds) as [readonly string[], readonly string[]]
const SAMPLES: readonly { title: string; build: (journey: Journey) => Journey }[] = [
  {
    title: 'Phối 3+2',
    build: j => [...THIEN_LOI.slice(0, 3), ...HUYEN_VU.slice(3)].reduce(wear, { ...j, worn: {} }),
  },
  { title: 'Thiên Lôi 5/5', build: j => THIEN_LOI.reduce(wear, { ...j, worn: {} }) },
  { title: 'Huyền Vũ 5/5', build: j => HUYEN_VU.reduce(wear, { ...j, worn: {} }) },
  {
    title: 'Tìm đủ Huyền Vũ, mặc lẻ',
    build: j => ({ ...HUYEN_VU.reduce((next, id) => wear({ ...next, worn: {} }, id), j), worn: j.worn }),
  },
]
const openingShelf = () => ({ stock: [0, 1, 2, 3].map(i => GEAR[i * 6 + 3]!.id), cursor: 0 })

export function renderShop(gallery: Gallery, host: HTMLElement) {
  let shelf = openingShelf()
  const locked = new Set<string>()
  let previewing: string | null = null
  let run = gallery.journey.get().run

  const reroll = () => {
    shelf = restock(shelf.stock, locked, shelf.cursor)
    previewing = null
    draw()
  }

  const item = (id: string) => {
    const gear = gearById(id)
    const lock = () => {
      if (!locked.delete(id)) locked.add(id)
      draw()
    }
    const preview = () => {
      previewing = id
      draw()
    }
    return el('article', { className: 'card' },
      iconCanvas(gallery.images, id, 56),
      el('strong', {}, gear.name),
      el('span', {}, `${SLOT_NAMES[gear.slot]} · ${gearPrice(gear.rarity)} xu · hành ${gear.element}`),
      button('Xem trước', preview),
      button(locked.has(id) ? '🔒 Đã khóa' : 'Khóa', lock, { ariaPressed: String(locked.has(id)) }),
    )
  }

  const difference = (title: string, lines: readonly string[], tone: string) =>
    lines.length ? [el('p', { className: tone }, `${title}: ${lines.join(' · ')}`)] : []

  const preview = (journey: Journey) => {
    if (!previewing) return el('p', {}, 'Chọn “Xem trước” để so mốc bộ và dòng ngũ hành.')
    const id = previewing
    const swap = previewSwap(journey.worn, id)
    const price = gearPrice(gearById(id).rarity)
    const refund = refundFor(journey.worn, gearById(id).slot)
    const buy = () => {
      gallery.journey.set({ ...wear(journey, id), coins: journey.coins - price + refund })
      previewing = null
      draw()
    }
    const slots = (list: readonly GearSlot[]) => list.map(slot => `dòng ẩn ${SLOT_NAMES[slot]}`)
    return el('div', { className: 'card preview' },
      el('strong', {}, `Thay bằng ${nameOf(id)}${refund ? ` · bán món cũ +${refund} xu` : ''}`),
      ...difference('Mở', [...swap.gained, ...slots(swap.opened)], 'gain'),
      ...difference('Mất', [...swap.lost, ...slots(swap.closed)], 'cost'),
      button('Mua và mặc', buy, { disabled: journey.coins + refund < price }),
    )
  }

  const wornView = (worn: Worn) => {
    const bonuses = evaluateGear(worn)
    return el('div', { className: 'worn' },
      ...GEAR_SLOTS.map(slot => {
        const id = worn[slot]
        const icon = id ? iconCanvas(gallery.images, id, 40) : el('span', { className: 'empty' })
        const link = bonuses.links.includes(slot) ? ' · dòng ẩn mở' : ''
        return el('figure', {}, icon, el('figcaption', {}, `${SLOT_NAMES[slot]}${link}`))
      }),
    )
  }

  const draw = () => {
    const journey = gallery.journey.get()
    if (journey.run !== run) {
      run = journey.run
      shelf = openingShelf()
      locked.clear()
      previewing = null
    }
    host.replaceChildren(
      el('div', { className: 'bar' },
        ...SAMPLES.map(sample => button(sample.title, () => gallery.journey.set(sample.build(gallery.journey.get())))),
        button('Chơi lại (mất hết sức mạnh)', () => replayRun(gallery)),
      ),
      el('div', { className: 'bar' },
        el('strong', {}, `${journey.coins} xu (minh họa)`),
        button('+500 xu', () => gallery.journey.set({ coins: journey.coins + 500 })),
        button('Đổi hàng', reroll),
      ),
      el('div', { className: 'cards' }, ...shelf.stock.map(item)),
      preview(journey),
      wornView(journey.worn),
    )
  }
  gallery.journey.watch(draw)
}

export function renderCollection(gallery: Gallery, host: HTMLElement) {
  let tab: 'sets' | 'relics' = 'sets'

  const piece = (id: string, found: boolean) =>
    el('figure', { className: found ? '' : 'unfound' },
      iconCanvas(gallery.images, id, 48),
      el('figcaption', {}, `${nameOf(id)}${found ? '' : ' · chưa tìm'}`),
    )

  const sets = (journey: Journey) =>
    GEAR_SETS.map(set =>
      el('article', { className: 'card' },
        el('strong', {}, `${set.name} · ${STATUS[setStatus(set.id, journey)]}`),
        el('div', { className: 'worn' }, ...set.pieceIds.map(id => piece(id, journey.found.includes(id)))),
        el('ul', {}, ...set.tiers.map(tier => el('li', {}, `${tier.pieces} món: ${tier.text}`))),
      ),
    )

  const relics = (journey: Journey) =>
    RELICS.map(relic => {
      const found = journey.found.includes(relic.id)
      const held = journey.relics.includes(relic.id)
      const state = held ? 'Đang mang' : found ? 'Đã từng nhận' : 'Chưa nhận'
      return el('article', { className: `card${found ? '' : ' unfound'}` },
        piece(relic.id, found),
        el('strong', {}, state),
        el('p', {}, relicUse(relic.id)),
      )
    })

  const draw = () => {
    const journey = gallery.journey.get()
    const choose = (next: typeof tab) => () => {
      tab = next
      draw()
    }
    host.replaceChildren(
      el('div', { className: 'bar' },
        button('Bộ trang bị', choose('sets'), { ariaPressed: String(tab === 'sets') }),
        button('Bảo vật', choose('relics'), { ariaPressed: String(tab === 'relics') }),
      ),
      el('div', { className: 'cards' }, ...(tab === 'sets' ? sets(journey) : relics(journey))),
    )
  }
  gallery.journey.watch(draw)
}
