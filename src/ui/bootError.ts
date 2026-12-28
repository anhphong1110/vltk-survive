export const WEBGL_ERROR =
  'Trình duyệt này không bật WebGL nên game không vẽ được trận đánh. Hãy bật tăng tốc phần cứng hoặc dùng trình duyệt khác.'
export const ART_ERROR = 'Không tải được hình của game. Hãy kiểm tra mạng rồi tải lại trang.'

const NOTICE_STYLE =
  'position:fixed;top:0;left:0;right:0;z-index:20;display:flex;align-items:center;justify-content:center;gap:12px;' +
  'padding:calc(12px + env(safe-area-inset-top, 0px)) 16px 12px;pointer-events:none;' +
  'text-align:center;color:var(--text);background:var(--panel-overlay)'
const DISMISS_STYLE =
  'flex:none;min-width:44px;min-height:44px;padding:8px 14px;border:1px solid var(--line);border-radius:8px;' +
  'background:var(--card);color:inherit;font:inherit;cursor:pointer;pointer-events:auto'

export function showBootError(root: HTMLElement, message: string): HTMLElement {
  const notice = document.createElement('div')
  notice.style.cssText = NOTICE_STYLE
  const text = document.createElement('p')
  text.className = 'boot-error'
  text.setAttribute('role', 'alert')
  text.style.margin = '0'
  text.textContent = message
  notice.append(text)
  root.append(notice)
  return notice
}

export function showArtError(root: HTMLElement): void {
  const notice = showBootError(root, ART_ERROR)
  const dismiss = document.createElement('button')
  dismiss.type = 'button'
  dismiss.textContent = 'Đóng'
  dismiss.style.cssText = DISMISS_STYLE
  dismiss.addEventListener('click', () => notice.remove())
  notice.append(dismiss)
}

export function createOrExplainWebgl<Created>(
  create: () => Created,
  webglWorks: () => boolean,
  explain: (error: unknown) => void,
): Created | null {
  try {
    return create()
  } catch (error) {
    if (webglWorks()) throw error
    explain(error)
    return null
  }
}

export function hasWebgl(): boolean {
  return document.createElement('canvas').getContext('webgl') !== null
}
