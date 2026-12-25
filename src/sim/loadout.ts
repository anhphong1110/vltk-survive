import { characterById } from '../data/characters'
import type { CharacterDef } from '../data/types'
import { treeOf } from '../data/trees'
import type { TreeDef } from '../data/trees/types'
import { computeBuild, type Build, type OwnedSkill } from '../rules/build'
import { perksOf, skillsOf } from '../rules/tree'
import type { Run } from './run'

export interface Loadout {
  character: CharacterDef
  tree: TreeDef
  skills: OwnedSkill[]
  build: Build
}

export function loadoutOf({ characterId, mode, learned, worn }: Run): Loadout {
  const character = characterById(characterId)
  const tree = treeOf(character.sect)
  const skills = skillsOf(tree, learned)
  const build = computeBuild(character, mode, skills, Object.values(worn), perksOf(tree, learned))
  return { character, tree, skills, build }
}
