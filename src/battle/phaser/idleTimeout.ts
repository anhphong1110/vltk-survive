import type { Loader } from 'phaser'

export const ART_SILENCE_MS = 60_000

export function timeOutOnSilence(loader: Loader.LoaderPlugin): void {
  loader.on('addfile', (_key: string, _type: string, _loader: unknown, file: Loader.File) => restartOnData(file))
}

function restartOnData(file: Loader.File): void {
  const load = file.load
  file.load = () => {
    load.call(file)
    const request: XMLHttpRequest | null = file.xhrLoader
    if (!request) return
    const sentMs = performance.now()
    request.addEventListener('progress', () => {
      request.timeout = performance.now() - sentMs + ART_SILENCE_MS
    })
  }
}
