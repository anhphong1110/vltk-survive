import { useState } from 'preact/hooks'
import { standingPicture } from '../../art/figures/foes.ts'
import { foeArt } from '../../art/manifest.ts'
import { SCARF_COLORS, tintOf } from '../../art/palette.ts'
import type { ElementId } from '../../contracts/elements.ts'
import type { HostileKindId } from '../../contracts/enemies.ts'
import '../styles/foePortrait.css'

const PORTRAIT_SIZE = 96

const tintId = (element: ElementId) => `foe-tint-${element}`

function multiplyMatrix(color: string): string {
  const tint = tintOf(color)
  const [red, green, blue] = [16, 8, 0].map((shift) => ((tint >> shift) & 0xff) / 255)
  return `${red} 0 0 0 0  0 ${green} 0 0 0  0 0 ${blue} 0 0  0 0 0 1 0`
}

export function FoeTints() {
  return (
    <svg class="foe-tints" aria-hidden="true" focusable="false">
      {(Object.keys(SCARF_COLORS) as ElementId[]).map((element) => (
        <filter key={element} id={tintId(element)} color-interpolation-filters="sRGB">
          <feColorMatrix type="matrix" values={multiplyMatrix(SCARF_COLORS[element])} />
        </filter>
      ))}
    </svg>
  )
}

export function FoePortrait({ kind, element }: { kind: HostileKindId; element: ElementId }) {
  const [failed, setFailed] = useState(false)
  if (failed) return null
  const { sheet, mask, cell, top } = standingPicture(foeArt(kind, element).figure)
  const layer = (file: string, tint: { filter?: string }) => (
    <img
      loading="lazy"
      decoding="async"
      src={`${import.meta.env.BASE_URL}assets/art/${file}`}
      alt=""
      width={cell}
      height={cell}
      style={{ objectPosition: `0 ${-top}px`, transform: `scale(${PORTRAIT_SIZE / cell})`, ...tint }}
      onError={() => setFailed(true)}
    />
  )
  return (
    <span class="foe-portrait" aria-hidden="true" style={{ width: `${PORTRAIT_SIZE}px`, height: `${PORTRAIT_SIZE}px` }}>
      {layer(sheet, {})}
      {layer(mask, { filter: `url(#${tintId(element)})` })}
    </span>
  )
}
