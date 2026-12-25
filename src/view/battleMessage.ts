import { FINAL_WAVE } from '../data/waves'
import { bossRelic, type World } from '../sim/world'

export function battleMessage(world: World): string | null {
  const { status, wave } = world
  if (status === 'dead') return 'Bạn đã gục ngã\nNhấn Enter hoặc bấm chuột để xem kết quả'
  if (status !== 'cleared') return null
  const next = wave >= FINAL_WAVE ? 'xem kết quả' : 'vào trang Võ Công'
  return [`Qua màn ${wave}!`, ...relicLines(world), `Nhấn Enter hoặc bấm chuột để ${next}`].join('\n')
}

function relicLines(world: World): string[] {
  const relic = bossRelic(world)
  return relic ? [`Nhận được ${relic.name}`, relic.description] : []
}
