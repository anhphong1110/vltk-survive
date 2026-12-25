import { characterById } from '../data/characters'
import type { CharacterDef } from '../data/types'
import { treeOf } from '../data/trees'
import type { TreeDef } from '../data/trees/types'
import type { BuffId } from '../data/buffs'
import type { BuffChoice, BuffLoadout } from '../rules/buffs'
import { computeBuild, type Build, type OwnedSkill } from '../rules/build'
import { buffsOf, perksOf, skillsOf } from '../rules/tree'
import type { Run } from './run'

export interface Loadout {
  character: CharacterDef
  tree: TreeDef
  skills: OwnedSkill[]
  build: Build
}

export function boundBuffs({ learned, bindings }: Run, tree: TreeDef): BuffLoadout {
  const buffs = buffsOf(tree, learned)
  const bound = (id: BuffId | null): BuffChoice | null => buffs.find((buff) => buff.id === id) ?? null
  const [left, right] = bindings
  return [bound(left), bound(right)]
}

export function loadoutOf({ characterId, mode, learned, variants, worn, manuals }: Run): Loadout {
  const character = characterById(characterId)
  const tree = treeOf(character.sect)
  const skills = skillsOf(tree, learned, variants)
  const build = computeBuild(character, mode, skills, Object.values(worn), perksOf(tree, learned), manuals)
  return { character, tree, skills, build }
}
