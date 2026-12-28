export const WEBGL_ERROR =
  'Trình duyệt này không bật WebGL nên game không vẽ được trận đánh. Hãy bật tăng tốc phần cứng hoặc dùng trình duyệt khác.'
export const ART_ERROR = 'Không tải được hình của game. Hãy kiểm tra mạng rồi tải lại trang.'

const NOTICE_STYLE =
  'position:fixed;top:0;left:0;right:0;z-index:20;margin:0;padding:12px 16px;pointer-events:none;' +
  'text-align:center;color:var(--text);background:var(--panel-overlay)'

export function showBootError(root: HTMLElement, message: string): void {
  const notice = document.createElement('p')
  notice.className = 'boot-error'
  notice.setAttribute('role', 'alert')
  notice.style.cssText = NOTICE_STYLE
  notice.textContent = message
  root.append(notice)
}
