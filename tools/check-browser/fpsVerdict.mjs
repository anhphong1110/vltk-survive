export function fpsFailures({ fps, leanFrames, flames }, { minFps, needsFlames }) {
  return [
    fps < minFps && `under ${minFps} FPS`,
    leanFrames > 0 && `lean on ${leanFrames} frames`,
    needsFlames && flames.max === 0 && 'no flames drawn',
  ].filter(Boolean)
}
