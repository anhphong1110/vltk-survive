import { afterEach, describe, expect, it, vi } from 'vitest'
import { iconCell } from '../../review/truc-lam/catalog'
import { renderCampaign } from '../../review/truc-lam/gallery/panels/campaign'
import { renderCollection, renderShop } from '../../review/truc-lam/gallery/panels/gear'
import { bindScene } from '../../review/truc-lam/gallery/pickers'
import { galleryWith, JOURNEY, stubDom } from './fakes'
import { claimManual, manualOffer, previewSwap, relicUse, replay, restock, setStatus, wear, type Journey } from '../../review/truc-lam/gallery/journey'
import { GEAR } from '../../src/data/gear'
import { RELICS } from '../../src/data/relics'
import { HUYEN_LOI_TREE } from '../../src/data/trees/huyenLoi'

const fresh: Journey = JOURNEY
const thienLoi = ['chuongGioDong', 'aoBongDay', 'khanMatMeo', 'xaCapVai', 'dongXuChiDo']

const spent: Partial<Journey> = {
  worn: thienLoi.reduce(wear, JOURNEY).worn,
  relics: ['hoPhuHacLam', 'denHongCham', 'songDaoKhuyet'],
  manuals: ['nguLoi', 'liemTuc'],
  claimed: [2, 4],
  learned: ['loiTrong', 'thienKiep', 'tuLoi'],
  marked: true,
  coins: 90,
  found: thienLoi,
  activated: ['thienLoi'],
}

function panels() {
  const dom = stubDom()
  const gallery = galleryWith({ stage: 16, skill: 'thienKiep', rank: 10, variant: 'muaSet' }, spent)
  const [campaign, shop, collection] = [dom.host(), dom.host(), dom.host()]
  bindScene(gallery)
  renderCampaign(gallery, dom.asElement(campaign))
  renderShop(gallery, dom.asElement(shop))
  renderCollection(gallery, dom.asElement(collection))
  return { dom, gallery, campaign, shop, collection }
}

afterEach(() => vi.unstubAllGlobals())

describe('chơi lại từ hai bảng', () => {
  const buttons = [
    { name: 'kết quả hành trình', press: (p: ReturnType<typeof panels>) => {
      p.campaign.press('Kết quả')
      p.campaign.press('Chơi lại (mô phỏng)')
    } },
    { name: 'tiệm và trang bị', press: (p: ReturnType<typeof panels>) => p.shop.press('Chơi lại (mất hết sức mạnh)') },
  ]

  it.each(buttons)('nút ở $name bỏ hết sức mạnh, giữ lịch sử, vẽ lại mọi bảng', ({ press }) => {
    const all = panels()
    const { dom, gallery, campaign, shop, collection } = all
    shop.press('Khóa')
    shop.press('Đổi hàng')
    collection.press('Bảo vật')
    expect(collection.text).toContain('Đang mang')
    press(all)
    expect(gallery.config.get()).toMatchObject({
      stage: 1, skill: 'lienLoi', rank: 1, variant: undefined, relics: false,
    })
    expect(gallery.journey.get()).toEqual({ ...JOURNEY, run: 1, found: thienLoi, activated: ['thienLoi'] })
    expect(dom.byId('relics').checked).toBe(false)
    campaign.press('HUD')
    expect(campaign.text).toContain('Ải 1/20')
    expect(campaign.all().filter(n => n.tag === 'input' && n.checked)).toEqual([])
    expect(shop.text).toContain('0 xu')
    expect(shop.text).not.toContain('Đã khóa')
    expect(collection.text).not.toContain('Đang mang')
    campaign.press('Sau ải 2')
    expect(campaign.text).toContain('Chọn một bí kíp')
  })
})

describe('biểu tượng và hành trang', () => {
  it('ghép đúng ô theo ID kể cả khi cửa hàng đảo thứ tự', () => {
    const picked = ['lienLoi', 'thienKiep', 'canGoTao', 'ngocBoiSongNgu', 'hoPhuHacLam', 'matNaVoDien']
    expect(picked.map(iconCell)).toEqual([0, 2, 9, 33, 34, 37])
    const ids = [...Object.values(HUYEN_LOI_TREE.nodes), ...[...GEAR].reverse().map(g => g.id), ...RELICS.map(r => r.id)]
    expect(ids.map(iconCell).sort((a, b) => a - b)).toEqual(Array.from({ length: 38 }, (_, i) => i))
    expect(() => iconCell('missing')).toThrow()
  })

  it('xem trước đổi món cho biết mốc bộ và dòng ngũ hành mất hoặc mở', () => {
    const full = thienLoi.reduce(wear, fresh)
    const swap = previewSwap(full.worn, 'nonLaRong')
    expect(swap.lost.some(text => text.includes('Thiên Lôi Giáng Thế'))).toBe(true)
    expect(swap.gained).toEqual([])
    const link = previewSwap({ weapon: 'chuongGioDong', robe: 'aoBongDay' }, 'canGoTao')
    expect(link.closed).toEqual(['robe'])
    expect(previewSwap(link.worn, 'chuongGioDong').opened).toEqual(['robe'])
  })

  it('bộ sưu tập phân biệt còn thiếu, tìm đủ và từng mặc đủ', () => {
    const scattered = thienLoi.reduce((j, id) => wear({ ...j, worn: {} }, id), fresh)
    expect([setStatus('thienLoi', fresh), setStatus('thienLoi', scattered)]).toEqual(['missing', 'collected'])
    expect(setStatus('thienLoi', thienLoi.reduce(wear, fresh))).toBe('activated')
  })

  it('chơi lại bỏ hết sức mạnh kể cả Hổ Phù, giữ lịch sử', () => {
    const played = { ...thienLoi.reduce(wear, fresh), relics: ['hoPhuHacLam'], manuals: ['nguLoi'], coins: 90 }
    const again = replay(played)
    expect(again).toEqual({ ...fresh, run: 1, found: played.found, activated: ['thienLoi'] })
    expect(setStatus('thienLoi', again)).toBe('activated')
  })

  it('thẻ bảo vật nói cách dùng, Mặt Nạ chỉ là kỷ vật', () => {
    for (const relic of RELICS.filter(r => r.id !== 'matNaVoDien')) expect(relicUse(relic.id)).toBe(relic.description)
    expect(relicUse('matNaVoDien')).toBe('Kỷ vật trong hành trình này.')
  })

  it('mỗi mốc nghỉ chỉ chốt một bí kíp, chơi lại mở lại mốc', () => {
    const once = claimManual(fresh, 2, 'nguLoi')
    expect(claimManual(once, 2, 'liemTuc').manuals).toEqual(['nguLoi'])
    expect(claimManual(once, 4, 'liemTuc').manuals).toEqual(['nguLoi', 'liemTuc'])
    expect(claimManual(replay(once), 2, 'liemTuc').manuals).toEqual(['liemTuc'])
  })

  it('đổi hàng giữ món khóa và không bày trùng món', () => {
    const locked = new Set([GEAR[1]!.id])
    let shelf = { stock: [0, 1, 2, 3].map(i => GEAR[i]!.id), cursor: 0 }
    for (let turn = 0; turn < 40; turn++) {
      const next = restock(shelf.stock, locked, shelf.cursor)
      expect(next.stock[1]).toBe(GEAR[1]!.id)
      expect(new Set(next.stock).size).toBe(4)
      expect(next.stock.filter(id => shelf.stock.includes(id))).toEqual([GEAR[1]!.id])
      shelf = next
    }
  })

  it('bí kíp mời sau ải 2, 4, 8, 12, 16, đúng điều kiện, không lặp', () => {
    const known = { skills: ['lienLoi'], buffs: 0, variants: [] }
    expect([1, 3, 5, 17].map(wave => manualOffer(wave, [], known))).toEqual([[], [], [], []])
    const taken: string[] = []
    for (const wave of [2, 4, 8, 12, 16]) {
      const offer = manualOffer(wave, taken, known)
      expect(offer.length).toBeLessThanOrEqual(3)
      expect(new Set(offer.map(m => m.id)).size).toBe(offer.length)
      for (const { id } of offer) {
        expect(taken).not.toContain(id)
        expect(['loiCuong', 'phuDan', 'thienUy', 'duLuc', 'diHoa', 'amDuong', 'thienNhan']).not.toContain(id)
      }
      if (offer[0]) taken.push(offer[0].id)
    }
    expect(taken.length).toBeGreaterThanOrEqual(4)
  })
})
