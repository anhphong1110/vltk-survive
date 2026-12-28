import type { ComponentChildren } from 'preact'
import { useState } from 'preact/hooks'
import { hasIcon, iconUrl, type IconRef } from '../../art/iconIndex.ts'
import '../styles/artIcon.css'

interface ImageProps {
  readonly url: string | null
  readonly fallback: ComponentChildren
}

function IconImage({ url, fallback }: ImageProps) {
  const [state, setState] = useState<'loading' | 'loaded' | 'failed'>('loading')
  return (
    <>
      {state !== 'loaded' && fallback}
      {url !== null && state !== 'failed' && (
        <img
          loading="lazy"
          decoding="async"
          src={url}
          alt=""
          onLoad={() => setState('loaded')}
          onError={() => setState('failed')}
        />
      )}
    </>
  )
}

export const variantMark = (variant: 'A' | 'B' | null): 'a' | 'b' | null =>
  variant === 'A' ? 'a' : variant === 'B' ? 'b' : null

export function ArtIcon({ icon, fallback, mark = null }: {
  icon: IconRef
  fallback: ComponentChildren
  mark?: 'a' | 'b' | null
}) {
  const url = hasIcon(icon) ? iconUrl(icon) : null
  return (
    <span class="art-icon">
      <IconImage key={url ?? ''} url={url} fallback={fallback} />
      {mark && <span class="art-icon-mark" aria-hidden="true">{mark.toUpperCase()}</span>}
    </span>
  )
}
