import frames from './frames.json'

export type FoeName = keyof typeof frames

export function foeSheetFiles(name: FoeName): readonly string[] {
  const stem = frames[name].run > 0 ? name : `${name}-windup`
  return [`foes/${stem}.webp`, `foes/${stem}-mask.webp`]
}
