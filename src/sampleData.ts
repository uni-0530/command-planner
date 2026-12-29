import type { Block } from './types'

export const sampleBlocks: Block[] = [
  {
    id: 1, x: 2, z: 2, name: '残り時間を減らす', type: 'repeat', facing: 'east',
    command: 'scoreboard players remove #time game01 1',
    isConditional: false, isAlwaysActive: true, delay: 20, hasChest: false, chestName: '',
  },
  {
    id: 2, x: 3, z: 2, name: '本編へ進む', type: 'chain', facing: 'east',
    command: 'scoreboard players set #phase game01 2',
    isConditional: true, isAlwaysActive: true, delay: 0, hasChest: false, chestName: '',
  },
  {
    id: 3, x: 4, z: 7, name: 'リセット', type: 'impulse', facing: 'south',
    command: 'scoreboard players set #phase game01 0',
    isConditional: false, isAlwaysActive: false, delay: 0, hasChest: true, chestName: '見本',
  },
]


export const sampleWorlds: World[] = [
  { id: 1, name: '配信ミニゲーム', edition: 'bedrock', version: '' },
  { id: 2, name: 'もう1つのワールド', edition: 'java', version: '' },
]

export const samplePages: Page[] = [
  { id: 1, worldId: 1, name: '準備' },
  { id: 2, worldId: 1, name: '本編' },
  { id: 3, worldId: 2, name: '1ページ目' },
]

export const sampleItems: ChestItem[] = [
  { id: 1, blockId: 3, slot: 1, item: '鉄の剣', customName: '剣士', count: 1, memo: '捨てられない設定' },
  { id: 2, blockId: 3, slot: 2, item: '弓', customName: '弓使い', count: 1, memo: '' },
]

export const sampleScores: Score[] = [
  { id: 1, worldId: 1, objective: 'game01', name: '#phase', purpose: '1：準備、2：本編' },
  { id: 2, worldId: 1, objective: 'game01', name: '#time', purpose: '残りの秒数' },
  { id: 3, worldId: 1, objective: 'job', name: '', purpose: '役職の番号' },
]

export const sampleTags: Tag[] = [
  { id: 1, worldId: 1, name: 'pve', purpose: '参加者につける' },
]