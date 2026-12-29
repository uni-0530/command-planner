// 画面に出す言葉と記号の対応表
import type { BlockType, Edition, Facing } from './types'

export const TYPE_LABELS: Record<BlockType, string> = {
  impulse: 'インパルス',
  chain: 'チェーン',
  repeat: 'リピート',
}

export const TYPE_COLORS: Record<BlockType, string> = {
  impulse: 'bg-impulse',
  chain: 'bg-chain',
  repeat: 'bg-repeat',
}

export const ARROWS: Record<Facing, string> = {
  west: '←',
  north: '↑',
  south: '↓',
  east: '→',
}

export const FACING_LABELS: Record<Facing, string> = {
  west: '西',
  north: '北',
  south: '南',
  east: '東',
}

export const EDITION_LABELS: Record<Edition, string> = {
  bedrock: '統合版',
  java: 'Java版',
}
