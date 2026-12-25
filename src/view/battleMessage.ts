import { RELIC_GOLD } from '../data/relics'
import { STAGE } from '../data/stage'
import { FINAL_WAVE } from '../data/waves'
import { bossRelic, type World } from '../sim/world'

export function battleMessage(world: World): string | null {
  const { status, wave } = world
  if (status === 'dead') return 'Bạn đã gục ngã\nNhấn Enter hoặc bấm chuột để xem kết quả'
  if (status !== 'cleared') return null
  const last = wave >= FINAL_WAVE || wave === STAGE.lastWave
  const next = last ? 'xem kết quả' : 'vào trang Võ Công'
  return [`Qua màn ${wave}!`, ...relicLines(world), `Nhấn Enter hoặc bấm chuột để ${next}`].join('\n')
}

function relicLines(world: World): string[] {
  const won = bossRelic(world)
  if (!won) return []
  const { name } = won.relic
  return [won.carried ? `Đã mang ${name} · nhận ${RELIC_GOLD} vàng` : `Nhận được ${name}`]
}
