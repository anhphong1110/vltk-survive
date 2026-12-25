import { CHARACTERS, NEIGONGS } from '../data/characters'
import { MILESTONES, STARTING_CHARACTERS } from '../data/milestones'
import { relicById } from '../data/relics'
import { ELEMENT_NAMES, sectById } from '../data/sects'
import { skillById } from '../data/skills'
import { STAGE } from '../data/stage'
import type { CharacterDef, CharacterId, ModeId, RelicId, SectId } from '../data/types'

export interface CharacterCard {
  id: CharacterId
  name: string
  description: string
  sectId: SectId
  sect: string
  neigong: string
  stats: string[]
  starter: string
  unlocked: boolean
  unlock: string
}

export function relicChoices(owned: readonly RelicId[]): { relic: RelicId | null; label: string }[] {
  return [{ relic: null, label: 'Không mang' }, ...owned.map((relic) => ({ relic, label: relicById(relic).name }))]
}

export function recordText(bestWave: number): string {
  return bestWave > 0 ? `Kỷ lục: qua màn ${bestWave}` : 'Chưa qua màn nào'
}

export function cardDetail({ unlocked, sect }: CharacterCard): string {
  return unlocked ? sect : 'Khóa · điều kiện ở khung bên phải'
}

export function characterCards(mode: ModeId, unlocked: readonly string[]): CharacterCard[] {
  return CHARACTERS.map((character) => characterCard(character, mode, unlocked.includes(character.id)))
}

export function playableCards(mode: ModeId, unlocked: readonly string[]): CharacterCard[] {
  return characterCards(mode, unlocked).filter((card) => STAGE.characters.includes(card.id))
}

function characterCard(character: CharacterDef, mode: ModeId, unlocked: boolean): CharacterCard {
  const { id, name, description, base } = character
  const sect = sectById(character.sect)
  return {
    id,
    name,
    description,
    sectId: sect.id,
    sect: `${sect.name} · ${ELEMENT_NAMES[sect.element]}`,
    neigong: neigongText(character, mode),
    stats: [
      `Máu ${base.hp}`,
      `Giáp ${base.armor}`,
      `Tốc chạy ${base.speed}`,
      `Tầm đánh ${base.range}`,
      `Tốc đánh ${base.attackSpeed}`,
    ],
    starter: skillById(character.starter).name,
    unlocked,
    unlock: unlockText(id),
  }
}

function neigongText(character: CharacterDef, mode: ModeId): string {
  if (mode === 'loanVo') return 'Loạn Võ không dùng nội công'
  return NEIGONGS.find((neigong) => neigong.id === character.neigong)!.description
}

function unlockText(characterId: string): string {
  if (STARTING_CHARACTERS.includes(characterId)) return 'Mở sẵn từ đầu'
  return MILESTONES.find((milestone) => milestone.characterId === characterId)!.description
}
