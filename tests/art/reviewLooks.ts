import { BOOKS } from '../../src/art/effects/flipbook.ts'
import type { SimEvent } from '../../src/contracts/simEvents.ts'
import { casts, damageIn, mostOften, sheetClips, type Watched } from './reviewStage.ts'

export type Shows = (frames: readonly Watched[]) => number

const perCast = (skillId: string, shown: (cast: Watched[]) => boolean): Shows =>
  (frames) => casts(frames, skillId).filter(shown).length

const clipsOn = (sheet: string): Shows => (frames) => sheetClips(frames, sheet).length

const clipsFrom = (book: keyof typeof BOOKS): Shows => (frames) =>
  frames.flatMap(({ clips }) => clips.filter((clip) => clip.book.key === BOOKS[book].key)).length

const gusts: Shows = (frames) => frames.flatMap(({ clips }) => clips.filter(({ reverse }) => reverse)).length

export const eventClips = (type: SimEvent['type'], least: number): Shows => (frames) => frames
  .flatMap(({ events }) => events)
  .filter(({ event, clips }) => event.type === type && clips.length >= least).length

const strikeSpots = (skillId: string, least: number): Shows => perCast(skillId, (cast) => {
  const spots = cast.flatMap(({ events }) => events.flatMap(({ event }) => {
    if (event.type === 'skillStrikeLanded' && event.skillId === skillId) return [`${event.x} ${event.z}`]
    if (event.type !== 'skillPhaseStarted' || event.phase !== 'active' || event.skillId !== skillId) return []
    return [`${event.targetX} ${event.targetZ}`]
  }))
  return new Set(spots).size >= least
})

const sameFoe = (skillId: string, times: number): Shows =>
  perCast(skillId, (cast) => mostOften(damageIn(cast, skillId).map(({ uid }) => uid)) >= times)

const perCastClips = (skillId: string, sheet: string, least: number): Shows =>
  perCast(skillId, (cast) => sheetClips(cast, sheet).length >= least)

const onScreen = (skillId: string, sheet: string): Shows =>
  perCast(skillId, (cast) => cast.some(({ sprites }) => sprites.some(({ key }) => key === `${sheet}.webp`)))

const lasting = (holds: (frame: Watched) => boolean): Shows => (frames) => frames.filter(holds).length

const setTriggers = (...triggers: string[]): Shows => (frames) => Math.min(...triggers.map((trigger) =>
  frames.flatMap(({ events }) => events)
    .filter(({ event }) => event.type === 'setTriggered' && event.trigger === trigger).length))

export const DISTINCT_LOOKS: readonly (readonly [id: string, look: string, shows: Shows])[] = [
  ['skill:lienLoi-a', 'a chain through eight foes', perCast('lienLoi', (cast) =>
    new Set(damageIn(cast, 'lienLoi').map(({ uid }) => uid)).size >= 8)],
  ['skill:lienLoi-b', 'bolts coming back', sameFoe('lienLoi', 2)],
  ['skill:loiTrong-a', 'three widening rings', perCast('loiTrong', (cast) =>
    new Set(sheetClips(cast, 'thunder/nova').map(({ width }) => Math.round(width))).size >= 3)],
  ['skill:tranPhu-a', 'the gust that pulls in', gusts],
  ['skill:tranPhu-b', 'the blast when it runs out', clipsFrom('burst')],
  ['skill:thienTeTanLoi-a', 'three bolts on three foes', strikeSpots('thienTeTanLoi', 3)],
  ['skill:thienTeTanLoi-b', 'crossed slashes on a kill', eventClips('enemyKilled', 2)],
  ['skill:loiKiemTran-b', 'the swords diving', (frames) =>
    frames.flatMap(({ clips }) => clips.filter(({ travel }) => travel)).length],
  ['skill:lietDiaChan-b', 'three quakes', perCast('lietDiaChan', (cast) =>
    cast.filter((frame) => sheetClips([frame], 'thunder/lietDiaChan').length > 0).length >= 3)],
  ['skill:loiTruongTran-a', 'three blows', perCastClips('loiTruongTran', 'thunder/loiTruongTran', 3)],
  ['skill:thienLoiVong', 'lightning leaping from a dead foe', clipsFrom('bolt')],
  ['skill:thienLoiVong-a', 'lightning leaping from a dead foe', clipsFrom('bolt')],
  ['skill:thienLoiVong-a', 'the gust that pulls in', gusts],
  ['skill:thienLoiVong-b', 'lightning leaping from a dead foe', clipsFrom('bolt')],
  ['skill:thienLoiVong-b', 'a burst on a strong foe', eventClips('enemyDamaged', 1)],
  ['skill:nguLoiOanhDinh-a', 'seven bolts', strikeSpots('nguLoiOanhDinh', 7)],
  ['skill:hoaTienLienChau-a', 'an arrow through the fourth foe in a row', perCast('hoaTienLienChau', (cast) =>
    damageIn(cast, 'hoaTienLienChau').some(({ x, z }) => x > 250 && Math.abs(z) < 10))],
  ['skill:hoaTienLienChau-b', 'five arrows in the air together', perCast('hoaTienLienChau', (cast) =>
    cast.some(({ sprites }) => sprites.filter(({ key }) => key === 'fire/hoaTienLienChau.webp').length >= 5))],
  ['skill:phiDaoHoiToan-b', 'the hovering blade striking over and over', sameFoe('phiDaoHoiToan', 3)],
  ['skill:viemBocTram-a', 'an explosion on a kill', clipsOn('fire/blast')],
  ['skill:viemBocTram-b', 'an execution', clipsOn('fire/burst')],
  ['skill:hoaVuManThien-a', 'ground left burning', onScreen('hoaVuManThien', 'fire/scorch')],
  ['skill:xichViemXung-a', 'a trail of fire', onScreen('xichViemXung', 'fire/scorch')],
  ['skill:xichViemXung-b', 'a second dash', sameFoe('xichViemXung', 2)],
  ['skill:phuongHoangNietBan-a', 'ground left burning', onScreen('phuongHoangNietBan', 'fire/scorch')],
  ['skill:phuongHoangNietBan-b', 'an execution', clipsOn('fire/burst')],
  ['skill:phuongHoangNietBan-b', 'a rebirth flare on a kill', eventClips('enemyKilled', 1)],
  ['skill:hoaLienTram-b', 'a burst on armoured foes', clipsOn('fire/burst')],
  ['skill:chuTuocAn-a', 'the seal spreading', perCast('chuTuocAn', (cast) => cast.some(({ sprites }) =>
    new Set(sprites.filter(({ key }) => key === 'fire/chuTuocAn.webp').map(({ x, y }) => `${x} ${y}`)).size >= 2))],
  ['skill:cuuDuongLienHoa-b', 'the guard pulse', eventClips('skillContact', 2)],
  ['skill:hoTheLoiCuong', 'rings pulsing around the hero', clipsOn('thunder/nova')],
  ['skill:banThachLoiGiap', 'thunder thrown back', clipsOn('thunder/nova')],
  ['skill:duongViemHoTam', 'a blast when nearly dead', clipsOn('fire/blast')],
  ['legendary:huyetTamY', 'a blood shield', lasting(({ shield }) => shield > 0)],
  ['legendary:doanHonDao', 'bleeding foes', lasting(({ bleeding }) => bleeding > 0)],
  ['legendary:amDuongBoi', 'burning foes', lasting(({ burning }) => burning > 0)],
  ['set:huyenVu', 'both the shell and the stun ring', setTriggers('buffCast', 'shieldBreak')],
]
