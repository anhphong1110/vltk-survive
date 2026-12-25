import { characterById } from '../data/characters'
import { STAGE } from '../data/stage'
import type { Notice } from '../save/session'

const WARNINGS = {
  corrupt: 'Dữ liệu lưu bị hỏng, tiến trình bắt đầu lại từ đầu',
  unavailable: 'Trình duyệt chặn lưu trữ, tiến trình chỉ giữ đến khi đóng trang',
  unsaved: 'Không lưu được, tiến trình chỉ giữ đến khi đóng trang',
}

export function noticeText(notice: Notice): string {
  return notice.type === 'unlocked'
    ? `Đã mở nhân vật mới: ${characterById(notice.characterId).name}${laterStageNote(notice.characterId)}`
    : WARNINGS[notice.type]
}

export function laterStageNote(characterId: string): string {
  return STAGE.characters.includes(characterById(characterId).id) ? '' : ' (chơi được ở chặng sau)'
}
