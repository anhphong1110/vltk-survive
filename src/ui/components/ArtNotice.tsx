import { useState } from 'preact/hooks'
import type { ArtStatus } from '../../shell/gameShell.ts'
import { ART_ERROR, DISMISS_STYLE, NOTICE_STYLE } from '../bootError.ts'
import { Screen } from './Screen.tsx'

export function ArtNotice({ art }: { art: ArtStatus }) {
  const [dismissed, setDismissed] = useState(false)
  if (art.state === 'ready') {
    return art.zoneArtFailed && art.inBattle ? (
      <div class="art-missing" role="status">
        Một số hình chưa tải được. Bạn vẫn chơi tiếp được.
      </div>
    ) : null
  }
  if (art.state === 'loading') {
    return art.inBattle ? (
      <div class="art-loading" role="status">
        Đang tải hình…
      </div>
    ) : null
  }
  if (art.inBattle) {
    return (
      <Screen label="Không tải được hình" variant="art" noBack>
        <p class="boot-error" role="alert">
          {ART_ERROR}
        </p>
        <div class="actions column">
          <button type="button" data-primary onClick={() => location.reload()}>
            Tải lại trang
          </button>
        </div>
      </Screen>
    )
  }
  if (dismissed) return null
  return (
    <div style={NOTICE_STYLE}>
      <p class="boot-error" role="alert" style="margin:0">
        {ART_ERROR}
      </p>
      <button type="button" style={DISMISS_STYLE} onClick={() => setDismissed(true)}>
        Đóng
      </button>
    </div>
  )
}
