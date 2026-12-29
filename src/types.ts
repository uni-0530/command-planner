// データの形を決めるファイル

export type BlockType = 'impulse' | 'chain' | 'repeat'
export type Facing = 'north' | 'south' | 'west' | 'east'
export type Edition = 'bedrock' | 'java'

export type World = {
  id: number
  name: string
  edition: Edition
  version: string
}

export type Page = {
  id: number
  worldId: number
  name: string
}

export type Block = {
  id: number
  x: number
  z: number
  name: string
  type: BlockType
  facing: Facing
  command: string
  isConditional: boolean
  isAlwaysActive: boolean
  delay: number
  hasChest: boolean
  chestName: string
}

export type ChestItem = {
  id: number
  blockId: number
  slot: number
  item: string
  customName: string
  count: number
  memo: string
}

export type Score = {
  id: number
  worldId: number
  objective: string
  name: string
  purpose: string
}

export type Tag = {
  id: number
  worldId: number
  name: string
  purpose: string
}

// マスの場所
export type Cell = {
  x: number
  z: number
}
